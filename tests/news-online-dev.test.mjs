import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import test from "node:test";

import {
  EDGE_ORIGIN_ENV,
  EDGE_ORIGIN_LIST_ENV,
  ONLINE_DEVELOPMENT_SURFACES,
  ONLINE_ENVIRONMENT,
  ONLINE_PROFILE_ID,
  REPO_ROOT,
  assertEdgeReachable,
  assertFlutterDevice,
  buildOnlineDevPlan,
  createFlutterRunArgs,
  createOnlineRendererEnv,
  developmentSessionPath,
  formatPlan,
  normalizeOnlineEdgeOrigin,
  parseProdArgs,
  readOnlineProfileEnv,
  resolveDeclaredDevEdges,
  resolveNewsOemOnlineDevContext,
  resolveProdSession,
  resolveSelectedSurfaces,
  selectDeclaredDevEdge,
} from "../tools/news-online-dev.mjs";
import {
  NEWS_OEM_DEV_PROFILE_ID_ENV,
  NEWS_OEM_DEV_SURFACE_CONFIG_DIR_ENV,
  OEM_DOMAIN_ENV,
  readNewsOemDevSurfaceEnv,
} from "../tools/lib/oem-dev-surface-env.mjs";

const DECLARED_EDGE = "https://api.sdkwork.com";
const ALTERNATE_EDGE = "https://api.birdcoder.com";
const PROFILE_ENV = {
  [EDGE_ORIGIN_ENV]: DECLARED_EDGE,
  [EDGE_ORIGIN_LIST_ENV]: `${DECLARED_EDGE},${ALTERNATE_EDGE}`,
  SDKWORK_NEWS_PC_INTERNAL_DEV_PORT: "5577",
  SDKWORK_NEWS_H5_INTERNAL_DEV_PORT: "5578",
};

function repositoryPath(relative) {
  return path.join(REPO_ROOT, ...relative.split("/"));
}

test("the surface registry covers every shipped client root", () => {
  assert.deepEqual(
    Object.keys(ONLINE_DEVELOPMENT_SURFACES).sort(),
    ["flutter", "h5", "mini-program", "pc"],
  );
  for (const surface of Object.values(ONLINE_DEVELOPMENT_SURFACES)) {
    assert.equal(
      fs.existsSync(repositoryPath(surface.appRoot)),
      true,
      `${surface.id} application root ${surface.appRoot} must exist`,
    );
  }
  assert.deepEqual(
    Object.values(ONLINE_DEVELOPMENT_SURFACES)
      .filter((surface) => surface.kind === "vite")
      .map((surface) => surface.id),
    ["pc", "h5"],
  );
});

test("prod is a root command pinned to cloud production and delegates to the launcher", () => {
  const manifest = JSON.parse(fs.readFileSync(repositoryPath("package.json"), "utf8"));
  const prod = String(manifest.scripts?.prod ?? "");
  assert.match(prod, /--deployment-profile\s+cloud/u);
  assert.match(prod, /--environment\s+production/u);
  assert.match(prod, /node\s+"?tools\/news-online-dev\.mjs"?/u);
  assert.doesNotMatch(prod, /standalone|sdkwork-app\s+dev/u);
  assert.equal(
    typeof manifest.scripts?.["check:online-dev"],
    "string",
    "check:online-dev must run the online dev standard checker",
  );
});

test("cloud.production declares exactly one primary edge inside its allow-list", () => {
  const profileEnv = readOnlineProfileEnv();
  assert.equal(profileEnv[EDGE_ORIGIN_ENV], DECLARED_EDGE);
  const declared = resolveDeclaredDevEdges(profileEnv);
  assert.equal(declared.defaultOrigin, DECLARED_EDGE);
  assert.deepEqual(declared.allowed, [DECLARED_EDGE, ALTERNATE_EDGE]);
  assert.equal(profileEnv.SDKWORK_NEWS_PC_INTERNAL_DEV_PORT, "5577");
  assert.equal(profileEnv.SDKWORK_NEWS_H5_INTERNAL_DEV_PORT, "5578");
});

test("edge origins must be domain-only HTTPS origins", () => {
  assert.equal(normalizeOnlineEdgeOrigin(DECLARED_EDGE), DECLARED_EDGE);
  for (const invalid of [
    "",
    "http://api.sdkwork.com",
    "https://127.0.0.1",
    "https://localhost",
    "https://api.sdkwork.com:8443",
    "https://api.sdkwork.com/app/v3/api",
    "https://api.sdkwork.com?x=1",
    "https://user:pass@api.sdkwork.com",
  ]) {
    assert.throws(() => normalizeOnlineEdgeOrigin(invalid), /./u, `${invalid} must be rejected`);
  }
});

test("a requested edge may only confirm a declared one", () => {
  const declared = resolveDeclaredDevEdges(PROFILE_ENV);
  assert.equal(selectDeclaredDevEdge({ requested: undefined, declared }), DECLARED_EDGE);
  assert.equal(selectDeclaredDevEdge({ requested: ALTERNATE_EDGE, declared }), ALTERNATE_EDGE);
  assert.throws(
    () => selectDeclaredDevEdge({ requested: "https://api.example.com", declared }),
    /is not declared by cloud\.production/u,
  );
  assert.throws(() => resolveDeclaredDevEdges({}), /must declare SDKWORK_NEWS_WEB_DEV_API_PROXY_TARGET/u);
});

test("surface selection resolves ids, browser, all, lists, and duplicates", () => {
  const ids = (value) => resolveSelectedSurfaces(value).map((surface) => surface.id);
  assert.deepEqual(ids(undefined), ["pc"]);
  assert.deepEqual(ids("h5"), ["h5"]);
  assert.deepEqual(ids("browser"), ["pc", "h5"]);
  assert.deepEqual(ids("pc,h5,pc"), ["pc", "h5"]);
  assert.deepEqual(ids("all"), ["pc", "h5", "flutter"]);
  assert.deepEqual(ids("mini-program"), ["mini-program"]);
  assert.throws(() => ids("tablet"), /--architecture must be one of pc, h5, mini-program, flutter/u);
});

test("prod is pinned and single-browser-only for --port", () => {
  assert.throws(
    () => parseProdArgs(["--deployment-profile", "standalone"]),
    /pinned to deployment profile cloud/u,
  );
  assert.throws(
    () => parseProdArgs(["--environment", "development"]),
    /pinned to environment production/u,
  );
  assert.throws(() => parseProdArgs(["--port", "abc"]), /--port must be an integer/u);
  assert.throws(
    () => resolveProdSession({ argv: ["--architecture", "pc,h5", "--port", "6000"], profileEnv: PROFILE_ENV }),
    /--port applies to exactly one browser surface/u,
  );
  assert.throws(
    () => resolveProdSession({ argv: ["--architecture", "mini-program", "--port", "6000"], profileEnv: PROFILE_ENV }),
    /--port applies to browser surfaces only/u,
  );
  assert.throws(
    () => resolveProdSession({
      argv: ["--same-origin-fanout", "--browser-api-origin", ALTERNATE_EDGE],
      profileEnv: PROFILE_ENV,
    }),
    /mutually exclusive/u,
  );
  const single = resolveProdSession({ argv: ["--architecture", "h5", "--port", "6000"], profileEnv: PROFILE_ENV });
  assert.equal(single.ports.h5, 6000);
});

test("cloud style is the default browser transport", () => {
  const session = resolveProdSession({ argv: ["--architecture", "pc"], profileEnv: PROFILE_ENV });
  const [pc] = session.plan;
  assert.equal(session.edgeOrigin, DECLARED_EDGE);
  assert.equal(pc.mode, "cloud-edge-base");
  assert.equal(pc.rendererOrigin, "http://127.0.0.1:5577");
  assert.equal(pc.baseUrl, DECLARED_EDGE);
  assert.equal(pc.env.VITE_SDKWORK_NEWS_APPLICATION_PUBLIC_HTTP_URL, DECLARED_EDGE);
  assert.equal(pc.env.VITE_SDKWORK_NEWS_PLATFORM_API_GATEWAY_HTTP_URL, DECLARED_EDGE);
  assert.equal(pc.env.VITE_SDKWORK_IAM_APPLICATION_PUBLIC_HTTP_URL, DECLARED_EDGE);
  assert.equal(pc.env.VITE_SDKWORK_COMMENTS_APPLICATION_PUBLIC_HTTP_URL, DECLARED_EDGE);
  assert.equal(pc.env.VITE_SDKWORK_NEWS_ENVIRONMENT, ONLINE_ENVIRONMENT);
  assert.equal(pc.env.VITE_SDKWORK_NEWS_PROFILE_ID, ONLINE_PROFILE_ID);
  assert.equal(pc.env.VITE_SDKWORK_NEWS_DEMO_MODE, "false");
  assert.equal(pc.env.SDKWORK_DEV_API_PROXY_TARGET, undefined);
  assert.equal(pc.credentialTokenSource, "committed-profile");
  assert.deepEqual(pc.envKeys, [...pc.envKeys].sort());
});

test("a provisioned token from a private source wins over the committed profile", () => {
  const session = resolveProdSession({
    argv: ["--architecture", "pc"],
    profileEnv: PROFILE_ENV,
    env: { SDKWORK_ACCESS_TOKEN: "provisioned-public-application-token" },
  });
  assert.equal(session.plan[0].credentialTokenSource, "process-env");
  assert.match(
    formatPlan(session).join("\n"),
    /token\s+public application access token from process-env/u,
  );
});

test("the explicit fan-out fallback keeps the renderer origin and proxies the edge", () => {
  const session = resolveProdSession({
    argv: ["--architecture", "browser", "--same-origin-fanout"],
    profileEnv: PROFILE_ENV,
  });
  assert.equal(session.plan.length, 2);
  for (const entry of session.plan) {
    assert.equal(entry.mode, "same-origin-dev-server-fan-out");
    assert.equal(entry.baseUrl, entry.rendererOrigin);
    assert.equal(entry.env.SDKWORK_DEV_API_PROXY_TARGET, DECLARED_EDGE);
    assert.equal(entry.env.VITE_SDKWORK_NEWS_APPLICATION_PUBLIC_HTTP_URL, entry.rendererOrigin);
  }
  assert.ok(session.warnings.some((warning) => /same-origin-fanout/u.test(warning)));
});

test("the renderer env never invents a second edge authority", () => {
  const env = createOnlineRendererEnv({
    surface: ONLINE_DEVELOPMENT_SURFACES.pc,
    baseUrl: DECLARED_EDGE,
    edgeOrigin: DECLARED_EDGE,
  });
  for (const [key, value] of Object.entries(env)) {
    if (key.startsWith("VITE_SDKWORK_") && key.endsWith("_HTTP_URL")) {
      assert.equal(value, DECLARED_EDGE, `${key} must stay on the selected edge`);
    }
    assert.doesNotMatch(value, /127\.0\.0\.1|localhost/u, `${key} must not carry a workstation origin`);
  }
});

test("flutter receives the edge as compile-time defines and needs a device", () => {
  const args = createFlutterRunArgs({ edgeOrigin: DECLARED_EDGE, device: "chrome" });
  assert.deepEqual(args.slice(0, 3), ["run", "-d", "chrome"]);
  assert.ok(args.includes(`--dart-define=SDKWORK_APPLICATION_PUBLIC_HTTP_URL=${DECLARED_EDGE}`));
  assert.ok(args.includes(`--dart-define=SDKWORK_AGENTS_APP_API_URL=${DECLARED_EDGE}/app/v3/api`));
  assert.ok(args.includes(`--dart-define=SDKWORK_IAM_APP_API_URL=${DECLARED_EDGE}/app/v3/api`));
  assert.ok(args.includes("--dart-define=SDKWORK_DEPLOYMENT_PROFILE=cloud"));
  assert.ok(args.includes("--dart-define=SDKWORK_ENVIRONMENT=production"));
  assert.ok(args.includes(`--dart-define=SDKWORK_PROFILE_ID=${ONLINE_PROFILE_ID}`));
  assert.ok(args.includes("--dart-define=SDKWORK_NEWS_DEMO_MODE=false"));
  assert.throws(() => assertFlutterDevice(""), /Flutter online dev needs a device/u);

  const plan = buildOnlineDevPlan({
    surfaces: [ONLINE_DEVELOPMENT_SURFACES.flutter],
    edgeOrigin: DECLARED_EDGE,
  });
  // Windows launches the `flutter.bat` shim through an explicit cmd.exe wrapper
  // (Node refuses a shell-less `.bat` spawn and forbids args with `shell: true`).
  const planArgs = process.platform === "win32"
    ? plan[0].runner.args.slice(4)
    : plan[0].runner.args;
  assert.deepEqual(planArgs.slice(0, 3), ["run", "-d", "<device>"]);
  if (process.platform === "win32") {
    assert.equal(plan[0].runner.command, "cmd.exe");
    assert.deepEqual(plan[0].runner.args.slice(0, 4), ["/d", "/s", "/c", "flutter.bat"]);
  }
});

test("a manual surface is planned but never started", () => {
  const plan = buildOnlineDevPlan({
    surfaces: [ONLINE_DEVELOPMENT_SURFACES["mini-program"]],
    edgeOrigin: DECLARED_EDGE,
  });
  assert.equal(plan[0].runner, null);
  assert.match(plan[0].guidance, /not started by `pnpm prod`/u);
});

test("the dry-run plan lists every surface, the edge, and the injected keys", () => {
  const session = resolveProdSession({ argv: ["--architecture", "all"], profileEnv: PROFILE_ENV });
  const lines = formatPlan(session).join("\n");
  assert.match(lines, /profile\s+cloud\.production/u);
  assert.match(lines, new RegExp(`edge\\s+${DECLARED_EDGE}`, "u"));
  for (const id of ["pc", "h5", "flutter"]) {
    assert.match(lines, new RegExp(`surface\\s+${id} `, "u"));
  }
  assert.match(lines, /env\s+VITE_SDKWORK_NEWS_ENVIRONMENT=production/u);
  assert.match(lines, /dart-define:SDKWORK_AGENTS_APP_API_URL/u);
});

test("the prod CLI prints the dry-run plan and starts nothing", async () => {
  const result = await new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      ["tools/news-online-dev.mjs", "--architecture", "all", "--dry-run"],
      { cwd: REPO_ROOT, stdio: ["ignore", "pipe", "pipe"], windowsHide: true },
    );
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => { stdout += chunk; });
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.on("error", reject);
    child.on("exit", (code) => resolve({ code, stdout, stderr }));
  });
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /dry run, nothing started/u);
  for (const id of ["pc", "h5", "flutter"]) {
    assert.match(result.stdout, new RegExp(`surface\\s+${id} `, "u"));
  }
  assert.match(result.stdout, new RegExp(`edge\\s+${DECLARED_EDGE}`, "u"));
});

test("an undeclared edge fails before any surface starts", async () => {
  const result = await new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      ["tools/news-online-dev.mjs", "--api-origin", "https://api.example.com", "--dry-run"],
      { cwd: REPO_ROOT, stdio: ["ignore", "pipe", "pipe"], windowsHide: true },
    );
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => { stdout += chunk; });
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.on("error", reject);
    child.on("exit", (code) => resolve({ code, stdout, stderr }));
  });
  assert.equal(result.code, 1);
  assert.match(result.stderr, /is not declared by cloud\.production/u);
  assert.doesNotMatch(result.stdout, /surface\s+pc/u);
});

test("OEM online dev resolves birdcoder.com to the selected production edge and both verified surfaces", () => {
  const context = resolveNewsOemOnlineDevContext({
    rootDir: REPO_ROOT,
    domain: "birdcoder.com",
    env: {},
  });
  assert.equal(context.key, "birdcoder");
  assert.equal(context.domain, "birdcoder.com");
  assert.equal(context.profileId, "cloud.production");
  assert.equal(context.edge, "https://api.birdcoder.com");
  assert.equal(context.applicationOrigin, "https://birdcoder.com");
  assert.equal(context.delivery.apiTargetOrigin, context.edge);
  assert.equal(context.delivery.browserVisibleOrigin, "http://127.0.0.1:5575");
  assert.deepEqual(
    context.delivery.renderers.map((renderer) => renderer.architecture).sort(),
    ["h5", "pc-web"],
  );
  assert.equal(
    path.basename(context.surfaceFiles["sdkwork-news-pc"]),
    "birdcoder.com.sdkwork-news-pc.cloud.production.env",
  );
  assert.equal(
    path.basename(context.surfaceFiles["sdkwork-news-h5"]),
    "birdcoder.com.sdkwork-news-h5.cloud.production.env",
  );
  assert.equal(context.effectiveEnv.VITE_SDKWORK_OEM, "birdcoder");
  assert.equal(context.effectiveEnv.VITE_SDKWORK_PRIMARY_DOMAIN, "birdcoder.com");
  assert.equal(context.effectiveEnv[OEM_DOMAIN_ENV], "birdcoder.com");
  assert.equal(context.effectiveEnv[NEWS_OEM_DEV_PROFILE_ID_ENV], "cloud.production");
  assert.equal(
    context.effectiveEnv[NEWS_OEM_DEV_SURFACE_CONFIG_DIR_ENV],
    path.dirname(context.surfaceFiles["sdkwork-news-pc"]),
  );

  const binding = JSON.parse(fs.readFileSync(repositoryPath("etc/oem/birdcoder/oem.json"), "utf8"));
  const claims = (surfaceId) => JSON.parse(Buffer.from(
    context.surfaceEnvs[surfaceId].SDKWORK_ACCESS_TOKEN.split(".")[1],
    "base64url",
  ).toString("utf8"));
  const pcClaims = claims("sdkwork-news-pc");
  const h5Claims = claims("sdkwork-news-h5");
  assert.equal(pcClaims.app_id, binding.surfaces["sdkwork-news-pc"].deployApplicationId);
  assert.equal(h5Claims.app_id, binding.surfaces["sdkwork-news-h5"].deployApplicationId);
  assert.notEqual(pcClaims.app_id, h5Claims.app_id);
  for (const value of [pcClaims, h5Claims]) {
    assert.equal(value.environment, "production");
    assert.equal(value.deployment_profile, "cloud");
    assert.equal(value.runtime_target, "browser");
  }

  const markerEnv = {
    [NEWS_OEM_DEV_SURFACE_CONFIG_DIR_ENV]: path.dirname(context.surfaceFiles["sdkwork-news-h5"]),
    [NEWS_OEM_DEV_PROFILE_ID_ENV]: "cloud.production",
    [OEM_DOMAIN_ENV]: "birdcoder.com",
  };
  const h5RendererEnv = readNewsOemDevSurfaceEnv({
    configDir: repositoryPath("apps/sdkwork-news-h5"),
    env: markerEnv,
  });
  assert.equal(h5RendererEnv.VITE_SDKWORK_SURFACE, "h5");
  assert.equal(
    JSON.parse(Buffer.from(h5RendererEnv.SDKWORK_ACCESS_TOKEN.split(".")[1], "base64url").toString("utf8")).app_id,
    binding.surfaces["sdkwork-news-h5"].deployApplicationId,
  );
});

test("OEM online dev rejects unknown domains and surface-selection overrides before startup", async () => {
  assert.throws(
    () => resolveNewsOemOnlineDevContext({
      rootDir: REPO_ROOT,
      domain: "missing-oem.example",
      env: {},
    }),
    /does not resolve|not declared|no OEM binding/u,
  );
  const result = await new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      ["tools/news-online-dev.mjs", "--oem-domain", "birdcoder.com", "--architecture", "h5", "--dry-run"],
      { cwd: REPO_ROOT, stdio: ["ignore", "pipe", "pipe"], windowsHide: true },
    );
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => { stdout += chunk; });
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.on("error", reject);
    child.on("exit", (code) => resolve({ code, stdout, stderr }));
  });
  assert.equal(result.code, 1);
  assert.match(result.stderr, /do not combine --oem-domain/u);
  assert.doesNotMatch(result.stdout, /renderers:/u);
});

test("the OEM dry-run prints the verified binding, edge, entry, and both renderers", async () => {
  const result = await new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      ["tools/news-online-dev.mjs", "--oem-domain", "birdcoder.com", "--dry-run"],
      { cwd: REPO_ROOT, stdio: ["ignore", "pipe", "pipe"], windowsHide: true },
    );
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => { stdout += chunk; });
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.on("error", reject);
    child.on("exit", (code) => resolve({ code, stdout, stderr }));
  });
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /OEM: birdcoder \(birdcoder\.com\)/u);
  assert.match(result.stdout, /edge: https:\/\/api\.birdcoder\.com/u);
  assert.match(result.stdout, /entry: http:\/\/127\.0\.0\.1:5575/u);
  assert.match(result.stdout, /pc-web@127\.0\.0\.1:5577/u);
  assert.match(result.stdout, /h5@127\.0\.0\.1:5578/u);
  assert.doesNotMatch(result.stdout, /SDKWORK_ACCESS_TOKEN/u);
});

test("the session registry path is the shared development-session record", () => {
  const sessionPath = developmentSessionPath();
  assert.equal(path.basename(sessionPath), "development-session.json");
  assert.match(sessionPath.split(path.sep).join("/"), /sdkwork-app\/[^/]+\/development-session\.json$/u);
});

test("edge reachability fails closed unless the caller opts out", async () => {
  const server = http.createServer((request, response) => {
    if (request.url === "/healthz") {
      response.writeHead(200, { "content-type": "application/json" });
      response.end("{\"status\":\"ok\"}");
      return;
    }
    response.writeHead(404);
    response.end();
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    const reachable = await assertEdgeReachable(`http://127.0.0.1:${port}`);
    assert.equal(reachable.reachable, true);
    assert.equal(reachable.status, 200);
  } finally {
    server.close();
  }

  const closedPort = await new Promise((resolve) => {
    const probe = http.createServer();
    probe.listen(0, "127.0.0.1", () => {
      const { port: freePort } = probe.address();
      probe.close(() => resolve(freePort));
    });
  });
  await assert.rejects(
    () => assertEdgeReachable(`http://127.0.0.1:${closedPort}`, { timeoutMs: 1500 }),
    /is not reachable/u,
  );
  const tolerated = await assertEdgeReachable(`http://127.0.0.1:${closedPort}`, {
    allowUnreachable: true,
    timeoutMs: 1500,
  });
  assert.equal(tolerated.tolerated, true);
});

test("the contract document names the command, edge carrier, and every target", () => {
  const document = fs.readFileSync(repositoryPath("docs/online-dev-contract.md"), "utf8");
  assert.match(document, /pnpm prod/u);
  assert.match(document, /SDKWORK_NEWS_WEB_DEV_API_PROXY_TARGET/u);
  for (const target of Object.keys(ONLINE_DEVELOPMENT_SURFACES)) {
    assert.match(document, new RegExp(`\\b${target}\\b`, "u"));
  }
});
