#!/usr/bin/env node
/**
 * Online development surface: `pnpm prod` (`APP_ONLINE_DEV_SPEC.md`,
 * `PNPM_SCRIPT_SPEC.md` section 3.1).
 *
 * `prod` is the single governed development command that runs a local, fully
 * live-reloading client against an ALREADY DEPLOYED production environment. It
 * is a development surface: it starts only client dev tooling, never an API
 * gateway, worker, database, migration, or seed process, and it never builds,
 * packages, or deploys anything.
 *
 * The edge is not a second authority. `cloud.production` declares the only
 * allowed edges through `SDKWORK_NEWS_WEB_DEV_API_PROXY_TARGET` (primary) and
 * `SDKWORK_NEWS_WEB_DEV_API_PROXY_TARGETS` (allow-list); `--api-origin` and
 * `--browser-api-origin` may only CONFIRM one of those declared edges, and an
 * undeclared origin fails closed before any surface starts.
 *
 * Usage (from the repository root):
 *
 *   pnpm prod                                     # PC renderer, declared edge
 *   pnpm prod --architecture h5                   # H5 renderer
 *   pnpm prod --architecture all                  # every locally runnable surface
 *   pnpm prod --architecture pc,h5                # several renderers, one edge
 *   pnpm prod --api-origin https://api.birdcoder.com
 *   pnpm prod --browser-api-origin https://api.sdkwork.com
 *   pnpm prod --same-origin-fanout                # dev-server fan-out fallback
 *   pnpm prod --port 5577
 *   pnpm prod --dry-run                           # print the resolved plan
 *
 * Browser surfaces default to the cloud style of `APP_ONLINE_DEV_SPEC.md`
 * section 4: the document is served locally, every API call targets `<edge>`.
 * The deployed edge must then allow the workstation origin in its local debug
 * CORS allow-list; this session only reports a missing allowance, it never
 * widens the deployed policy. `--same-origin-fanout` is the explicit fallback
 * for deployments that cannot allow a workstation origin.
 */

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import {
  canonicalRepositoryRoot,
  createTopologyRuntime,
  loadEnvFile,
  loadTopologySpec,
  removeRuntimeStateFile,
  resolveRepositoryRuntimeStateDirectory,
  startAdaptiveWebDelivery,
  writePrivateJsonAtomically,
} from '@sdkwork/app-topology';

import {
  assertApplicationAccessToken,
  isApplicationAccessTokenPendingAppId,
} from '../../sdkwork-specs/tools/app-access-token.mjs';
import {
  oemBindingEnvironmentValues,
  readMaterialization,
  readTopologySpec,
  resolveSelectedOem,
} from '../../sdkwork-specs/tools/oem-binding.mjs';
import { assertOemSurfaceConfigFile } from '../../sdkwork-specs/tools/oem-surface-config.mjs';

import {
  NEWS_OEM_DEV_PROFILE_ID_ENV,
  NEWS_OEM_DEV_SURFACE_CONFIG_DIR_ENV,
  OEM_DOMAIN_ENV,
} from './lib/oem-dev-surface-env.mjs';

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** The one lifecycle profile `prod` may select. */
export const ONLINE_PROFILE_ID = 'cloud.production';
export const ONLINE_DEPLOYMENT_PROFILE = 'cloud';
export const ONLINE_ENVIRONMENT = 'production';

/** Declared edge carriers of the `cloud.production` topology profile. */
export const EDGE_ORIGIN_ENV = 'SDKWORK_NEWS_WEB_DEV_API_PROXY_TARGET';
export const EDGE_ORIGIN_LIST_ENV = 'SDKWORK_NEWS_WEB_DEV_API_PROXY_TARGETS';

/** Dev-server fan-out carrier consumed by `tools/dev-server-config.mjs`. */
export const DEV_API_PROXY_TARGET_ENV = 'SDKWORK_DEV_API_PROXY_TARGET';

/** Flutter device fallback when `--device` is not passed. */
export const FLUTTER_DEVICE_ENV = 'SDKWORK_NEWS_FLUTTER_DEVICE';

const PC_SURFACE_ID = 'sdkwork-news-pc';
const H5_SURFACE_ID = 'sdkwork-news-h5';
const OEM_BROWSER_SURFACES = Object.freeze([PC_SURFACE_ID, H5_SURFACE_ID]);
const OEM_BROWSER_API_ORIGIN_ENV = 'SDKWORK_BROWSER_API_ORIGIN';

const SESSION_HEARTBEAT_MS = 2_000;
const SESSION_STALE_MS = 15_000;
const HEALTH_TIMEOUT_MS = 5_000;
const EDGE_ORIGIN_PATTERN = /^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+\/?$/u;
const LOOPBACK_HOSTNAMES = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]']);

/**
 * Runtime surfaces `--architecture` can select.
 *
 * `kind` decides how the selected edge reaches the client
 * (`APP_ONLINE_DEV_SPEC.md` section 4):
 *
 * - `vite`: browser renderer; the client keeps the deployed lifecycle identity.
 * - `flutter`: `flutter run` receives the edge as compile-time defines.
 * - `manual`: the runtime target has no automatable local runner in this
 *   repository; the session prints platform guidance and never pretends to
 *   have started it.
 */
export const ONLINE_DEVELOPMENT_SURFACES = Object.freeze({
  pc: Object.freeze({
    id: 'pc',
    label: 'PC',
    kind: 'vite',
    appRoot: 'apps/sdkwork-news-pc',
    portEnv: 'SDKWORK_NEWS_PC_INTERNAL_DEV_PORT',
    defaultPort: 5577,
  }),
  h5: Object.freeze({
    id: 'h5',
    label: 'H5',
    kind: 'vite',
    appRoot: 'apps/sdkwork-news-h5',
    portEnv: 'SDKWORK_NEWS_H5_INTERNAL_DEV_PORT',
    defaultPort: 5578,
  }),
  'mini-program': Object.freeze({
    id: 'mini-program',
    label: 'Mini program',
    kind: 'manual',
    appRoot: 'apps/sdkwork-news-mini-program',
    guidance:
      'The mini program compiles a fixed runtime profile in src/bootstrap/environment.ts and does not read a '
      + 'generated per-session overlay yet, so this repository cannot pin the selected online edge for the '
      + 'WeChat DevTools runner. It is not started by `pnpm prod`; introduce the generated EnvConfig module of '
      + 'APP_RUNTIME_ENV_SPEC.md section 3.1 before declaring it automatable. See docs/online-dev-contract.md.',
  }),
  flutter: Object.freeze({
    id: 'flutter',
    label: 'Flutter',
    kind: 'flutter',
    appRoot: 'apps/sdkwork-news-flutter-mobile',
  }),
});

function fail(message) {
  throw new Error(message);
}

/**
 * Normalize one declared edge origin.
 *
 * A fan-out target is a deployed domain: credentials, ports, paths, loopback and
 * raw IP literals are all workstation leakage into a deployable profile value.
 *
 * @param {string} value candidate origin.
 * @param {string} [label] value name used in the error message.
 * @returns {string} normalized origin.
 */
export function normalizeOnlineEdgeOrigin(value, label = EDGE_ORIGIN_ENV) {
  const raw = String(value ?? '').trim();
  if (!raw) {
    fail(`${label} must declare a deployed HTTPS edge origin.`);
  }
  if (!EDGE_ORIGIN_PATTERN.test(raw)) {
    fail(`${label} must be a domain-only HTTPS origin such as https://api.sdkwork.com, got ${raw}.`);
  }
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    fail(`${label} is not an absolute URL: ${raw}.`);
  }
  if (parsed.protocol !== 'https:') {
    fail(`${label} must use HTTPS: ${raw}.`);
  }
  if (LOOPBACK_HOSTNAMES.has(parsed.hostname.toLowerCase())) {
    fail(`${label} must name a deployed edge, not loopback: ${raw}.`);
  }
  if (parsed.port !== '' || parsed.username !== '' || parsed.password !== '') {
    fail(`${label} must not carry a port or credentials: ${raw}.`);
  }
  if (parsed.pathname !== '/' || parsed.search !== '' || parsed.hash !== '') {
    fail(`${label} must be an origin without path, query, or fragment: ${raw}.`);
  }
  return parsed.origin;
}

/**
 * Read the edge origins the online dev profile declares.
 *
 * @param {Record<string, string>} profileEnv resolved topology profile values.
 * @returns {{ defaultOrigin: string, allowed: string[] }} declared edges, primary first.
 */
export function resolveDeclaredDevEdges(profileEnv = {}) {
  const allowed = [];
  const register = (value, label) => {
    const origin = normalizeOnlineEdgeOrigin(value, label);
    if (!allowed.includes(origin)) {
      allowed.push(origin);
    }
  };
  const primary = String(profileEnv[EDGE_ORIGIN_ENV] ?? '').trim();
  if (!primary) {
    fail(
      `${ONLINE_PROFILE_ID} must declare ${EDGE_ORIGIN_ENV} so the prod dev surface has one declared edge.`,
    );
  }
  register(primary, EDGE_ORIGIN_ENV);
  for (const entry of String(profileEnv[EDGE_ORIGIN_LIST_ENV] ?? '').split(',')) {
    if (entry.trim()) {
      register(entry, EDGE_ORIGIN_LIST_ENV);
    }
  }
  return { defaultOrigin: allowed[0], allowed };
}

/**
 * Resolve the requested edge against the declared set.
 *
 * @param {{ requested?: string, declared: { defaultOrigin: string, allowed: string[] }, flag?: string }} options
 * @returns {string} selected origin.
 */
export function selectDeclaredDevEdge({ requested, declared, flag = '--api-origin' }) {
  const candidate = String(requested ?? '').trim();
  if (!candidate) {
    return declared.defaultOrigin;
  }
  const origin = normalizeOnlineEdgeOrigin(candidate, flag);
  if (!declared.allowed.includes(origin)) {
    fail(
      `${flag} ${origin} is not declared by ${ONLINE_PROFILE_ID}; `
      + `the online dev surface never repoints the topology profile (declared: ${declared.allowed.join(', ')}).`,
    );
  }
  return origin;
}

/**
 * Resolve which surfaces `--architecture` selects.
 *
 * @param {string | undefined} value architecture token.
 * @returns {ReadonlyArray<object>} selected surfaces in declaration order.
 */
export function resolveSelectedSurfaces(value) {
  const surfaces = Object.values(ONLINE_DEVELOPMENT_SURFACES);
  const tokens = String(value ?? 'pc')
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter((token) => token.length > 0);
  if (tokens.length === 0) {
    tokens.push('pc');
  }
  const selected = [];
  const add = (surface) => {
    if (!selected.some((entry) => entry.id === surface.id)) {
      selected.push(surface);
    }
  };
  for (const token of tokens) {
    if (token === 'all') {
      // `all` selects every surface with an automated local runner. A `manual`
      // surface must be requested explicitly so its platform guidance is never
      // skipped by a bulk selection.
      for (const surface of surfaces.filter((entry) => entry.kind !== 'manual')) {
        add(surface);
      }
      continue;
    }
    if (token === 'browser') {
      for (const surface of surfaces.filter((entry) => entry.kind === 'vite')) {
        add(surface);
      }
      continue;
    }
    const surface = ONLINE_DEVELOPMENT_SURFACES[token];
    if (!surface) {
      fail(
        `--architecture must be one of ${surfaces.map((entry) => entry.id).join(', ')}, `
        + `browser, all, or a comma-separated list of those, got ${value}.`,
      );
    }
    add(surface);
  }
  if (selected.length === 0) {
    fail('--architecture did not select a surface.');
  }
  return selected;
}

/**
 * Resolve the local dev-server ports of the browser surfaces.
 *
 * @param {Record<string, string>} profileEnv resolved topology profile values.
 * @param {Record<string, number>} overrides explicit `--port` overrides.
 * @param {Record<string, string | undefined>} [env] process environment.
 * @returns {Record<string, number>} port per browser surface id.
 */
export function readSurfacePorts(profileEnv = {}, overrides = {}, env = process.env) {
  const ports = {};
  for (const surface of Object.values(ONLINE_DEVELOPMENT_SURFACES)) {
    if (surface.kind !== 'vite') {
      continue;
    }
    const raw = overrides[surface.id] ?? env[surface.portEnv] ?? profileEnv[surface.portEnv] ?? surface.defaultPort;
    const port = Number(raw);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      fail(`${surface.portEnv} must be an integer TCP port between 1 and 65535, got ${raw}.`);
    }
    ports[surface.id] = port;
  }
  return ports;
}

/**
 * Build the Vite renderer environment of the online dev surface.
 *
 * The keys mirror what the news browser runtime reads, so the local document
 * resolves the same deployed lifecycle identity as the deployed bundle while the
 * API base stays on the edge (cloud style) or on the renderer with a
 * server-side fan-out (explicit fallback).
 *
 * @param {{ surface: object, baseUrl: string, edgeOrigin: string, sameOriginFanout?: boolean }} options
 * @returns {Record<string, string>} renderer environment.
 */
export function createOnlineRendererEnv({ surface, baseUrl, edgeOrigin, sameOriginFanout = false }) {
  const base = String(baseUrl).replace(/\/+$/u, '');
  const env = {
    SDKWORK_DEPLOYMENT_PROFILE: ONLINE_DEPLOYMENT_PROFILE,
    SDKWORK_ENVIRONMENT: ONLINE_ENVIRONMENT,
    SDKWORK_NEWS_DEPLOYMENT_PROFILE: ONLINE_DEPLOYMENT_PROFILE,
    SDKWORK_NEWS_ENVIRONMENT: ONLINE_ENVIRONMENT,
    SDKWORK_NEWS_PROFILE_ID: ONLINE_PROFILE_ID,
    SDKWORK_NEWS_RUNTIME_TARGET: 'browser',
    VITE_SDKWORK_DEPLOYMENT_PROFILE: ONLINE_DEPLOYMENT_PROFILE,
    VITE_SDKWORK_ENVIRONMENT: ONLINE_ENVIRONMENT,
    VITE_SDKWORK_PROFILE_ID: ONLINE_PROFILE_ID,
    VITE_SDKWORK_RUNTIME_TARGET: 'browser',
    // The news resolvers read the application-prefixed identity key, not only
    // the generic one, and a lifecycle environment must never be inferred from
    // the Vite mode string.
    VITE_SDKWORK_NEWS_DEPLOYMENT_PROFILE: ONLINE_DEPLOYMENT_PROFILE,
    VITE_SDKWORK_NEWS_ENVIRONMENT: ONLINE_ENVIRONMENT,
    VITE_SDKWORK_NEWS_PROFILE_ID: ONLINE_PROFILE_ID,
    VITE_SDKWORK_NEWS_RUNTIME_TARGET: 'browser',
    // A deployed production client never runs the demo (fixture) services.
    VITE_SDKWORK_NEWS_DEMO_MODE: 'false',
    // Every capability resolves `<origin>` and appends its own `/app/v3/api`
    // path prefix, exactly like the deployed cloud client.
    VITE_SDKWORK_NEWS_APPLICATION_PUBLIC_HTTP_URL: base,
    VITE_SDKWORK_NEWS_PLATFORM_API_GATEWAY_HTTP_URL: base,
    VITE_SDKWORK_IAM_APPLICATION_PUBLIC_HTTP_URL: base,
    VITE_SDKWORK_COMMENTS_APPLICATION_PUBLIC_HTTP_URL: base,
  };
  if (sameOriginFanout) {
    env[DEV_API_PROXY_TARGET_ENV] = edgeOrigin;
  }
  return env;
}

/**
 * Build the `flutter run` arguments for the selected edge.
 *
 * The Flutter root reads its URLs from `String.fromEnvironment`, so the edge is
 * injected as compile-time defines on the command line and never in a source
 * file (`APP_ONLINE_DEV_SPEC.md` section 4).
 *
 * @param {{ edgeOrigin: string, device?: string }} options
 * @returns {string[]} `flutter run` arguments.
 */
export function createFlutterRunArgs({ edgeOrigin, device }) {
  const appApiBaseUrl = `${edgeOrigin}/app/v3/api`;
  const resolvedDevice = String(device ?? '').trim() || '<device>';
  return [
    'run',
    '-d', resolvedDevice,
    `--dart-define=SDKWORK_ENV=${ONLINE_ENVIRONMENT}`,
    `--dart-define=SDKWORK_ENVIRONMENT=${ONLINE_ENVIRONMENT}`,
    `--dart-define=SDKWORK_DEPLOYMENT_PROFILE=${ONLINE_DEPLOYMENT_PROFILE}`,
    `--dart-define=SDKWORK_PROFILE_ID=${ONLINE_PROFILE_ID}`,
    '--dart-define=SDKWORK_RUNTIME_TARGET=flutter-android',
    '--dart-define=SDKWORK_NEWS_DEMO_MODE=false',
    `--dart-define=SDKWORK_APPLICATION_PUBLIC_HTTP_URL=${edgeOrigin}`,
    `--dart-define=SDKWORK_AGENTS_APP_API_URL=${appApiBaseUrl}`,
    `--dart-define=SDKWORK_IAM_APP_API_URL=${appApiBaseUrl}`,
    `--dart-define=SDKWORK_MCP_APP_API_URL=${appApiBaseUrl}`,
  ];
}

/** Fail closed when a Flutter surface is launched without a target device. */
export function assertFlutterDevice(device) {
  if (String(device ?? '').trim()) {
    return;
  }
  fail(
    'Flutter online dev needs a device: pass --device <id> or set '
    + `${FLUTTER_DEVICE_ENV} (for example \`chrome\`, \`windows\`, or a device id from \`flutter devices\`).`,
  );
}

/**
 * Fail closed when the Flutter toolchain is not installed or not on PATH.
 *
 * @returns {boolean} true when the surface can start.
 */
export function assertFlutterToolchain() {
  const probe = process.platform === 'win32'
    ? spawnSync('where', ['flutter'], { encoding: 'utf8', windowsHide: true })
    : spawnSync('which', ['flutter'], { encoding: 'utf8', windowsHide: true });
  if (probe.status === 0) {
    return true;
  }
  fail(
    'the Flutter toolchain is not installed or not on PATH; install the Flutter SDK and re-run, '
    + 'or select a browser surface with --architecture pc,h5. See docs/online-dev-contract.md.',
  );
}

/** Resolve the Vite CLI of one browser application root. */
function resolveViteBin(appRoot) {
  const candidates = [
    path.join(REPO_ROOT, appRoot, 'node_modules', 'vite', 'bin', 'vite.js'),
    path.join(REPO_ROOT, 'node_modules', 'vite', 'bin', 'vite.js'),
  ];
  const found = candidates.find((candidate) => fs.existsSync(candidate));
  if (!found) {
    fail(`Vite is not installed for ${appRoot}; run \`pnpm install\` before \`pnpm prod\`.`);
  }
  // Absolute, because the dev server runs with the application root as cwd.
  return found;
}

/**
 * Resolve the complete online dev plan for the selected surfaces.
 *
 * Exported so the contract test can pin the per-runtime edge injection, the
 * fail-closed branches, and the dry-run plan without starting any tool.
 *
 * @param {{ surfaces: ReadonlyArray<object>, ports?: Record<string, number>,
 *   edgeOrigin: string, browserApiOrigin?: string, sameOriginFanout?: boolean,
 *   device?: string }} options
 * @returns {ReadonlyArray<object>} one plan entry per surface.
 */
export function buildOnlineDevPlan({
  surfaces,
  ports = {},
  edgeOrigin,
  browserApiOrigin = '',
  sameOriginFanout = false,
  device = '',
  credentialTokenSource = 'committed-profile',
}) {
  return surfaces.map((surface) => {
    if (surface.kind === 'vite') {
      const port = ports[surface.id];
      if (!port) {
        fail(`${surface.portEnv} is required to plan the ${surface.id} surface.`);
      }
      const rendererOrigin = `http://127.0.0.1:${port}`;
      // Cloud style is the default: the browser uses the deployed edge as its
      // API base exactly like the deployed client does. `--same-origin-fanout`
      // keeps the renderer origin as the base and reaches the edge through the
      // dev server when the deployed edge cannot allow a local origin.
      const cloudBaseUrl = browserApiOrigin || edgeOrigin;
      const baseUrl = sameOriginFanout ? rendererOrigin : cloudBaseUrl;
      const env = createOnlineRendererEnv({
        surface,
        baseUrl,
        edgeOrigin,
        sameOriginFanout,
      });
      return {
        surface,
        kind: surface.kind,
        appRoot: surface.appRoot,
        port,
        rendererOrigin,
        baseUrl,
        mode: sameOriginFanout ? 'same-origin-dev-server-fan-out' : 'cloud-edge-base',
        credentialTokenSource,
        env,
        envKeys: Object.keys(env).sort(),
        runner: {
          command: process.execPath,
          args: [
            resolveViteBin(surface.appRoot),
            '--host', '127.0.0.1',
            '--port', String(port),
            '--strictPort',
            '--mode', ONLINE_PROFILE_ID,
          ],
          shell: false,
        },
      };
    }
    if (surface.kind === 'flutter') {
      const flutterArgs = createFlutterRunArgs({ edgeOrigin, device });
      // Node refuses to spawn a Windows `.bat` shim without a shell, and
      // `shell: true` forbids arguments (DEP0190), so the batch is launched
      // through an explicit `cmd.exe` wrapper instead.
      const isWindows = process.platform === 'win32';
      return {
        surface,
        kind: surface.kind,
        appRoot: surface.appRoot,
        env: {},
        envKeys: [
          'dart-define:SDKWORK_ENVIRONMENT',
          'dart-define:SDKWORK_DEPLOYMENT_PROFILE',
          'dart-define:SDKWORK_PROFILE_ID',
          'dart-define:SDKWORK_APPLICATION_PUBLIC_HTTP_URL',
          'dart-define:SDKWORK_AGENTS_APP_API_URL',
        ],
        runner: isWindows
          ? { command: 'cmd.exe', args: ['/d', '/s', '/c', 'flutter.bat', ...flutterArgs], shell: false }
          : { command: 'flutter', args: flutterArgs, shell: false },
      };
    }
    return {
      surface,
      kind: surface.kind,
      appRoot: surface.appRoot,
      env: {},
      envKeys: [],
      runner: null,
      guidance: surface.guidance,
    };
  });
}

/** Parse the `prod` CLI. */
export function parseProdArgs(argv) {
  // `pnpm prod -- --architecture h5` forwards the separator itself because the
  // script is a direct `node` invocation, not a `pnpm run` delegation.
  const args = argv.filter((token) => token !== '--');
  const { values } = parseArgs({
    args,
    options: {
      architecture: { type: 'string' },
      'client-architecture': { type: 'string' },
      'oem-domain': { type: 'string' },
      'api-origin': { type: 'string' },
      'browser-api-origin': { type: 'string' },
      'same-origin-fanout': { type: 'boolean', default: false },
      port: { type: 'string' },
      device: { type: 'string' },
      'deployment-profile': { type: 'string', default: ONLINE_DEPLOYMENT_PROFILE },
      environment: { type: 'string', default: ONLINE_ENVIRONMENT },
      'dry-run': { type: 'boolean', default: false },
      'allow-unreachable': { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
    strict: true,
  });
  if (values.help) {
    return { help: true };
  }
  if (values['deployment-profile'] !== ONLINE_DEPLOYMENT_PROFILE) {
    fail(
      `prod is pinned to deployment profile ${ONLINE_DEPLOYMENT_PROFILE}; use \`pnpm dev\` or \`pnpm dev:cloud\` for other profiles.`,
    );
  }
  if (values.environment !== ONLINE_ENVIRONMENT) {
    fail(
      `prod is pinned to environment ${ONLINE_ENVIRONMENT}; use \`pnpm dev\` or \`pnpm dev:cloud\` for other lifecycles.`,
    );
  }
  const architecture = values.architecture ?? values['client-architecture'];
  const port = values.port === undefined ? undefined : String(values.port).trim();
  if (port !== undefined && !/^[0-9]+$/u.test(port)) {
    fail(`--port must be an integer TCP port between 1 and 65535, got ${values.port}.`);
  }
  return {
    architecture,
    'oem-domain': values['oem-domain'],
    'api-origin': values['api-origin'],
    'browser-api-origin': values['browser-api-origin'],
    'same-origin-fanout': values['same-origin-fanout'],
    port,
    device: values.device,
    'dry-run': values['dry-run'],
    'allow-unreachable': values['allow-unreachable'],
  };
}

/**
 * Resolve the whole online dev session from the CLI and the topology profile.
 *
 * @param {{ argv: string[], profileEnv: Record<string, string>, env?: Record<string, string | undefined> }} input
 * @returns {object} resolved session (options, surfaces, plan, warnings).
 */
export function resolveProdSession({ argv, profileEnv, env = process.env }) {
  const options = parseProdArgs(argv);
  if (options.help) {
    return { help: true };
  }
  const declared = resolveDeclaredDevEdges(profileEnv);
  const edgeOrigin = selectDeclaredDevEdge({ requested: options['api-origin'], declared });
  const browserApiOrigin = options['browser-api-origin']
    ? selectDeclaredDevEdge({
      requested: options['browser-api-origin'],
      declared,
      flag: '--browser-api-origin',
    })
    : '';
  if (browserApiOrigin && options['same-origin-fanout']) {
    fail('--same-origin-fanout and --browser-api-origin are mutually exclusive: pick one transport.');
  }
  const surfaces = resolveSelectedSurfaces(options.architecture);
  const browserSurfaces = surfaces.filter((surface) => surface.kind === 'vite');
  const overrides = {};
  if (options.port !== undefined) {
    if (browserSurfaces.length === 0) {
      fail('--port applies to browser surfaces only; the selection has no browser surface.');
    }
    if (browserSurfaces.length > 1) {
      fail(
        '--port applies to exactly one browser surface; select one of '
        + `${browserSurfaces.map((surface) => surface.id).join(', ')} with --architecture.`,
      );
    }
    overrides[browserSurfaces[0].id] = Number(options.port);
  }
  const ports = readSurfacePorts(profileEnv, overrides, env);
  const device = String(options.device ?? env[FLUTTER_DEVICE_ENV] ?? '').trim();
  // The public application access token every renderer carries before an
  // interactive session exists: a provisioned value from a private secret source
  // wins over the committed profile carrier (`IAM_CREDENTIAL_ENTRY_SPEC.md` §4/5).
  const credentialTokenSource = String(env.SDKWORK_ACCESS_TOKEN ?? '').trim()
    ? 'process-env'
    : 'committed-profile';
  const plan = buildOnlineDevPlan({
    surfaces,
    ports,
    edgeOrigin,
    browserApiOrigin,
    sameOriginFanout: options['same-origin-fanout'],
    device,
    credentialTokenSource,
  });
  const warnings = [];
  if (options['same-origin-fanout']) {
    warnings.push(
      '--same-origin-fanout keeps the renderer origin as the API base and fans the API prefixes out through the '
      + 'local dev server. It is NOT the cloud-style surface: the deployed CORS allow-list is bypassed only for '
      + 'this session and the deployed edge must still accept the dev-server proxy.',
    );
  }
  for (const entry of plan) {
    if (entry.kind === 'manual') {
      warnings.push(`${entry.surface.id}: ${entry.guidance}`);
    }
  }
  return {
    options,
    declared,
    edgeOrigin,
    browserApiOrigin,
    surfaces,
    ports,
    device,
    plan,
    warnings,
  };
}

/** Read the resolved `cloud.production` topology profile. */
export function readOnlineProfileEnv(repoRoot = REPO_ROOT) {
  const specPath = path.join(repoRoot, 'specs', 'topology.spec.json');
  const spec = loadTopologySpec(specPath);
  const runtime = createTopologyRuntime(spec, repoRoot, specPath);
  return runtime.loadProfile(ONLINE_PROFILE_ID);
}

function relativeToRoot(filePath, rootDir = REPO_ROOT) {
  return path.relative(rootDir, filePath).replaceAll('\\', '/');
}

function trimmed(value) {
  return String(value ?? '').trim();
}

function expectedOemSurfaceEnv({ selectedOem, domain, edge, applicationOrigin, surfaceId }) {
  return {
    VITE_SDKWORK_OEM: selectedOem.key,
    VITE_SDKWORK_PRIMARY_DOMAIN: domain,
    VITE_SDKWORK_PROFILE_ID: ONLINE_PROFILE_ID,
    VITE_SDKWORK_DEPLOYMENT_PROFILE: ONLINE_DEPLOYMENT_PROFILE,
    VITE_SDKWORK_ENVIRONMENT: ONLINE_ENVIRONMENT,
    VITE_SDKWORK_SURFACE: surfaceId === PC_SURFACE_ID ? 'pc' : 'h5',
    VITE_SDKWORK_NEWS_PLATFORM_API_GATEWAY_HTTP_URL: edge,
    VITE_SDKWORK_NEWS_APPLICATION_PUBLIC_HTTP_URL: applicationOrigin,
  };
}

function validateOemSurfaceEnv({
  values,
  selectedOem,
  domain,
  environmentBinding,
  edge,
  applicationOrigin,
  surfaceId,
  appId,
  filePath,
  rootDir,
}) {
  for (const [key, expected] of Object.entries(expectedOemSurfaceEnv({
    selectedOem,
    domain,
    edge,
    applicationOrigin,
    surfaceId,
  }))) {
    if (values[key] !== expected) {
      throw new Error(
        `OEM online-dev surface config ${relativeToRoot(filePath, rootDir)} declares `
        + `${key}=${values[key] ?? '<missing>'}, expected ${expected}.`,
      );
    }
  }
  const token = trimmed(values.SDKWORK_ACCESS_TOKEN);
  if (!token) {
    throw new Error(`OEM online-dev surface config ${relativeToRoot(filePath, rootDir)} is missing SDKWORK_ACCESS_TOKEN.`);
  }
  const organizationId = trimmed(environmentBinding.organizationId ?? '0') || '0';
  assertApplicationAccessToken(token, {
    appId,
    tenantId: trimmed(environmentBinding.tenantId),
    organizationId,
    environment: ONLINE_ENVIRONMENT,
    deploymentProfile: ONLINE_DEPLOYMENT_PROFILE,
    runtimeTarget: 'browser',
    loginScope: organizationId === '0' ? 'TENANT' : 'ORGANIZATION',
    ownershipScope: trimmed(selectedOem.binding.tokens?.ownershipScope) || 'TENANT',
  });
}

/**
 * Resolve and verify one explicit OEM domain for `cloud.production` PC/H5
 * online dev. This reads carriers only; it never materializes or deploys.
 */
export function resolveNewsOemOnlineDevContext({ rootDir = REPO_ROOT, domain, env = process.env } = {}) {
  const requestedDomain = trimmed(domain);
  if (!requestedDomain) {
    throw new Error('OEM online dev requires --oem-domain <domain> or SDKWORK_OEM_DOMAIN.');
  }
  const selectedOem = resolveSelectedOem({ rootDir, domain: requestedDomain, env: {} });
  if (!selectedOem) {
    throw new Error(`OEM domain ${requestedDomain} does not resolve to a declared binding.`);
  }
  if (selectedOem.binding.release?.enabled === false) {
    throw new Error(
      `OEM binding ${selectedOem.key} is staged (release.enabled=false); `
      + 'complete registration before starting an online dev session.',
    );
  }
  const domainName = trimmed(selectedOem.binding.brand?.primaryDomain);
  const environmentBinding = selectedOem.binding.environments?.[ONLINE_ENVIRONMENT];
  if (!environmentBinding) {
    throw new Error(`OEM binding ${selectedOem.key} declares no ${ONLINE_ENVIRONMENT} environment.`);
  }
  const edge = normalizeOnlineEdgeOrigin(
    environmentBinding.apiBaseUrl,
    `OEM ${selectedOem.key} ${ONLINE_ENVIRONMENT}.apiBaseUrl`,
  );
  const applicationBaseUrl = trimmed(environmentBinding.applicationBaseUrl)
    || trimmed(environmentBinding.applicationOrigin)
    || (domainName ? `https://${domainName}` : '');
  const applicationOrigin = normalizeOnlineEdgeOrigin(
    applicationBaseUrl,
    `OEM ${selectedOem.key} ${ONLINE_ENVIRONMENT}.applicationBaseUrl`,
  );

  const specPath = path.join(rootDir, 'specs', 'topology.spec.json');
  const runtime = createTopologyRuntime(loadTopologySpec(specPath), rootDir, specPath);
  const profileEnv = runtime.loadProfile(ONLINE_PROFILE_ID);
  const oemLayer = oemBindingEnvironmentValues(selectedOem.binding, ONLINE_PROFILE_ID, {
    topologySpec: readTopologySpec(rootDir),
    materialization: readMaterialization(rootDir),
  });

  const surfaceEnvs = {};
  const surfaceFiles = {};
  for (const surfaceId of OEM_BROWSER_SURFACES) {
    const appId = trimmed(selectedOem.binding.surfaces?.[surfaceId]?.deployApplicationId);
    if (!appId || isApplicationAccessTokenPendingAppId(appId)) {
      throw new Error(`OEM binding ${selectedOem.key} has no provisioned deploy application anchor for ${surfaceId}.`);
    }
    const verified = assertOemSurfaceConfigFile({
      rootDir,
      domain: domainName,
      surfaceId,
      profileId: ONLINE_PROFILE_ID,
      format: 'vite',
    });
    const values = loadEnvFile(verified.filePath);
    validateOemSurfaceEnv({
      values,
      selectedOem,
      domain: domainName,
      environmentBinding,
      edge,
      applicationOrigin,
      surfaceId,
      appId,
      filePath: verified.filePath,
      rootDir,
    });
    surfaceEnvs[surfaceId] = values;
    surfaceFiles[surfaceId] = verified.filePath;
  }

  const pcSurfaceEnv = surfaceEnvs[PC_SURFACE_ID];
  const effectiveEnv = {
    ...env,
    ...profileEnv,
    ...oemLayer,
    ...pcSurfaceEnv,
  };
  effectiveEnv[NEWS_OEM_DEV_SURFACE_CONFIG_DIR_ENV] = path.dirname(surfaceFiles[PC_SURFACE_ID]);
  effectiveEnv[NEWS_OEM_DEV_PROFILE_ID_ENV] = ONLINE_PROFILE_ID;
  effectiveEnv[OEM_DOMAIN_ENV] = domainName;
  effectiveEnv[OEM_BROWSER_API_ORIGIN_ENV] = edge;

  const plan = runtime.resolvePlan(ONLINE_PROFILE_ID, 'browser', undefined, { profileEnv: effectiveEnv });
  const delivery = (plan.browserDeliveries ?? []).find((candidate) => (
    candidate.deliveryMode === 'dev-server-proxy'
    && Array.isArray(candidate.renderers)
    && candidate.renderers.length > 0
  ));
  if (!delivery) {
    throw new Error(`${ONLINE_PROFILE_ID} declares no adaptive browser development delivery.`);
  }
  if (delivery.apiTargetOrigin !== edge) {
    throw new Error(
      `${ONLINE_PROFILE_ID} browser delivery targets ${delivery.apiTargetOrigin}, expected the selected OEM edge ${edge}.`,
    );
  }
  return {
    rootDir,
    selectedOem,
    key: selectedOem.key,
    domain: domainName,
    profileId: ONLINE_PROFILE_ID,
    environmentBinding,
    edge,
    applicationOrigin,
    runtime,
    plan,
    delivery,
    profileEnv,
    oemLayer,
    surfaceEnvs,
    surfaceFiles,
    effectiveEnv,
  };
}

function formatOemPlan(context) {
  const renderers = context.delivery.renderers
    .map((renderer) => `${renderer.architecture}@${renderer.host}:${renderer.port} (${renderer.applicationRoot})`)
    .join(', ');
  return [
    'OEM online dev plan (dry run; no process or network access)',
    `  OEM: ${context.key} (${context.domain})`,
    `  profile: ${context.profileId}`,
    `  edge: ${context.edge} (browser API base: direct cross-origin)`,
    `  application origin: ${context.applicationOrigin}`,
    `  surface config (verified): ${relativeToRoot(context.surfaceFiles[PC_SURFACE_ID], context.rootDir)}`,
    `  surface config (verified): ${relativeToRoot(context.surfaceFiles[H5_SURFACE_ID], context.rootDir)}`,
    `  entry: ${context.delivery.browserVisibleOrigin}`,
    `  renderers: ${renderers}`,
  ];
}

function probeLoopbackPort(host, port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.listen({ host, port, exclusive: true }, () => {
      server.close(() => resolve(true));
    });
  });
}

async function assertOemAdaptiveBindingsAvailable(delivery) {
  const ingress = new URL(delivery.browserVisibleOrigin);
  const targets = [
    { label: 'adaptive web ingress', host: ingress.hostname, port: Number.parseInt(ingress.port, 10) },
    ...delivery.renderers.map((renderer) => ({
      label: `${renderer.architecture} renderer`,
      host: renderer.host,
      port: renderer.port,
    })),
  ];
  for (const target of targets) {
    if (!Number.isInteger(target.port) || target.port <= 0) continue;
    if (!(await probeLoopbackPort(target.host, target.port))) {
      throw new Error(
        `OEM online dev cannot start: ${target.label} port ${target.host}:${target.port} is already in use. `
        + 'Stop the conflicting local process (for example `pnpm stop`) and retry so PC/mobile selection never falls back.',
      );
    }
  }
}

async function runOemAdaptiveSession(context, options, env = process.env) {
  await assertEdgeReachable(context.edge, {
    allowUnreachable: options['allow-unreachable'],
  });
  const cors = await probeCloudStyleCors({
    edgeOrigin: context.edge,
    rendererOrigins: [context.delivery.browserVisibleOrigin],
  });
  for (const result of cors) {
    if (!result.allowed) {
      console.warn(
        `[news-prod] warning: ${context.edge} does not answer a CORS preflight for ${result.origin} (${result.detail}). `
        + 'The deployed production allow-list is not widened.',
      );
    }
  }
  assertNoLiveSession();
  await assertOemAdaptiveBindingsAvailable(context.delivery);

  const report = {
    stdout: (message) => process.stdout.write(`[news-prod] ${message}\n`),
    stderr: (message) => process.stderr.write(`[news-prod] ${message}\n`),
  };
  let handle;
  try {
    handle = await startAdaptiveWebDelivery({
      runtime: context.runtime,
      plan: context.plan,
      delivery: context.delivery,
      env: context.effectiveEnv,
      report,
    });
  } catch (error) {
    handle?.close?.();
    throw error;
  }
  const unavailable = context.delivery.renderers
    .filter((renderer) => {
      const started = [...handle.renderers.values()]
        .find((candidate) => candidate.architecture === renderer.architecture);
      return !started?.ready;
    })
    .map((renderer) => `${renderer.architecture} (${renderer.applicationRoot})`);
  if (unavailable.length > 0) {
    handle.close();
    throw new Error(
      `OEM online dev renderer(s) did not become ready: ${unavailable.join(', ')}. `
      + 'Refusing to serve one device class from the wrong renderer.',
    );
  }

  const childPids = [...handle.renderers.values()]
    .map((renderer) => renderer.child?.pid)
    .filter((pid) => Number.isSafeInteger(pid) && pid > 0);
  const sessionRecord = () => ({
    owner: 'sdkwork-news-prod',
    repoRoot: canonicalRepositoryRoot(context.rootDir),
    supervisorPid: process.pid,
    childPids,
    profileId: context.profileId,
    runtimeTarget: 'browser',
    ownedBindings: [],
    oem: context.key,
    domain: context.domain,
    edgeOrigin: context.edge,
    surfaces: ['pc', 'h5'],
    mode: 'oem-cloud-edge-direct',
  });
  writeRecordedSession(context.rootDir, sessionRecord());
  const heartbeat = setInterval(() => {
    try {
      writeRecordedSession(context.rootDir, sessionRecord());
    } catch {
      // The child pids remain authoritative for `pnpm stop` if heartbeat I/O fails.
    }
  }, SESSION_HEARTBEAT_MS);
  heartbeat.unref();

  let stopping = false;
  const cleanup = () => {
    if (stopping) return;
    stopping = true;
    clearInterval(heartbeat);
    try {
      handle.close();
    } catch {
      // Renderer children may already have exited.
    }
    clearRecordedSession(context.rootDir);
  };
  const signalExit = new Promise((resolve) => {
    const onSignal = () => {
      cleanup();
      resolve(0);
    };
    process.once('SIGINT', onSignal);
    process.once('SIGTERM', onSignal);
  });
  let resolveRendererExit;
  const rendererExit = new Promise((resolve) => {
    resolveRendererExit = resolve;
  });
  for (const [architecture, renderer] of handle.renderers) {
    const onRendererExit = (code, signal) => {
      if (stopping) return;
      report.stderr(
        `renderer ${architecture} exited unexpectedly (${signal ?? code ?? 'unknown'}); `
        + 'stopping the OEM session instead of serving a request from the wrong renderer.',
      );
      resolveRendererExit(1);
    };
    if (renderer.child.exitCode !== null || renderer.child.signalCode !== null) {
      onRendererExit(renderer.child.exitCode, renderer.child.signalCode);
    } else {
      renderer.child.once('exit', onRendererExit);
    }
  }

  report.stdout(
    `OEM online dev session ${context.key} (${context.domain}); ${context.profileId}; `
    + `edge ${context.edge}; entry ${context.delivery.browserVisibleOrigin} (client-only development surface)`,
  );
  report.stdout(
    `verified surface configs: ${relativeToRoot(context.surfaceFiles[PC_SURFACE_ID], context.rootDir)}, `
    + `${relativeToRoot(context.surfaceFiles[H5_SURFACE_ID], context.rootDir)}`,
  );
  report.stdout(`application origin: ${context.applicationOrigin}`);
  report.stdout(`browser API mode: direct cross-origin bases on ${context.edge}; production CORS is not widened`);
  try {
    return await Promise.race([signalExit, rendererExit]);
  } finally {
    cleanup();
  }
}

async function runOemOnlineDev(options, domain, env = process.env) {
  const incompatible = [
    ['--architecture', options.architecture],
    ['--client-architecture', options['client-architecture']],
    ['--api-origin', options['api-origin']],
    ['--browser-api-origin', options['browser-api-origin']],
    ['--same-origin-fanout', options['same-origin-fanout'] ? 'set' : undefined],
    ['--port', options.port],
    ['--device', options.device],
  ].filter(([, value]) => value !== undefined && value !== false && value !== '');
  if (incompatible.length > 0) {
    throw new Error(
      `OEM online dev starts the verified PC/H5 adaptive pair directly against the binding edge; `
      + `do not combine --oem-domain with ${incompatible.map(([flag]) => flag).join(', ')}.`,
    );
  }
  const context = resolveNewsOemOnlineDevContext({ rootDir: REPO_ROOT, domain, env });
  if (options['dry-run']) {
    console.log('[news-prod] resolved OEM plan (dry run, nothing started)');
    for (const line of formatOemPlan(context)) {
      console.log(`[news-prod] ${line}`);
    }
    return 0;
  }
  return runOemAdaptiveSession(context, options, env);
}

/** Format the resolved plan; this text is the verification artifact of the spec. */
export function formatPlan(session) {
  const { edgeOrigin, declared, options, plan } = session;
  const lines = [];
  lines.push(`profile   ${ONLINE_PROFILE_ID} (deploymentProfile=${ONLINE_DEPLOYMENT_PROFILE}, environment=${ONLINE_ENVIRONMENT})`);
  const edgeSource = options['api-origin'] ? '--api-origin' : EDGE_ORIGIN_ENV;
  lines.push(`edge      ${edgeOrigin} (declared by ${edgeSource}; allow-list ${declared.allowed.join(', ')})`);
  if (session.browserApiOrigin) {
    lines.push(`browser-api-origin ${session.browserApiOrigin} (browser surfaces only)`);
  }
  lines.push(
    options['same-origin-fanout']
      ? 'mode      same-origin-dev-server-fan-out (renderer-origin bases, dev-server proxy to the edge)'
      : 'mode      cloud-edge-base (local document, API calls target the deployed edge)',
  );
  for (const entry of plan) {
    lines.push('');
    lines.push(`surface   ${entry.surface.id} (${entry.surface.label}) kind=${entry.kind} appRoot=${entry.appRoot}`);
    if (entry.kind === 'vite') {
      lines.push(`  renderer ${entry.rendererOrigin}`);
      lines.push(`  base     ${entry.baseUrl}`);
      lines.push(`  token    public application access token from ${entry.credentialTokenSource}`);
    }
    if (entry.runner) {
      lines.push(`  runner   ${[entry.runner.command, ...entry.runner.args].join(' ')}`);
    } else {
      lines.push('  runner   (none: manual surface, not started)');
    }
    if (entry.kind === 'vite') {
      for (const key of entry.envKeys) {
        lines.push(`  env      ${key}=${entry.env[key]}`);
      }
    } else if (entry.envKeys.length > 0) {
      lines.push(`  defines  ${entry.envKeys.join(', ')}`);
    }
    if (entry.guidance) {
      lines.push(`  guidance ${entry.guidance}`);
    }
  }
  return lines;
}

/** Path of the shared development session registry `pnpm stop` reclaims. */
export function developmentSessionPath(repoRoot = REPO_ROOT) {
  return path.join(
    resolveRepositoryRuntimeStateDirectory({ repoRoot, owner: 'sdkwork-app' }),
    'development-session.json',
  );
}

function processIsAlive(pid) {
  if (!Number.isSafeInteger(pid) || pid <= 0) {
    return false;
  }
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

/** Read the recorded development session, if any. */
export function readRecordedSession(repoRoot = REPO_ROOT) {
  const sessionPath = developmentSessionPath(repoRoot);
  if (!fs.existsSync(sessionPath)) {
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(sessionPath, 'utf8'));
  } catch {
    return null;
  }
}

function writeRecordedSession(repoRoot, session) {
  writePrivateJsonAtomically(developmentSessionPath(repoRoot), {
    ...session,
    heartbeatAt: new Date().toISOString(),
  });
}

function clearRecordedSession(repoRoot) {
  removeRuntimeStateFile(developmentSessionPath(repoRoot));
}

/** Fail closed instead of clobbering a live development session registry. */
export function assertNoLiveSession(repoRoot = REPO_ROOT) {
  const session = readRecordedSession(repoRoot);
  if (!session) {
    return;
  }
  const heartbeatAt = Date.parse(session.heartbeatAt ?? '');
  const fresh = Number.isFinite(heartbeatAt) && Date.now() - heartbeatAt <= SESSION_STALE_MS;
  if (fresh && processIsAlive(session.supervisorPid)) {
    fail(
      `another development session (pid ${session.supervisorPid}) is already recorded for this repository; `
      + 'run `pnpm stop` before starting `pnpm prod`.',
    );
  }
}

/** Probe `/healthz` of the selected edge; fail closed unless explicitly allowed. */
export async function assertEdgeReachable(edgeOrigin, { allowUnreachable = false, timeoutMs = HEALTH_TIMEOUT_MS } = {}) {
  const url = `${edgeOrigin}/healthz`;
  let detail;
  try {
    const response = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.ok) {
      return { reachable: true, status: response.status };
    }
    detail = `HTTP ${response.status}`;
  } catch (error) {
    detail = error instanceof Error ? error.message : String(error);
  }
  if (allowUnreachable) {
    return { reachable: false, status: 0, detail, tolerated: true };
  }
  fail(
    `the selected edge ${url} is not reachable (${detail}). \`pnpm prod\` never falls back to a local stack; `
    + 'fix connectivity, or pass --allow-unreachable for offline diagnosis.',
  );
}

/**
 * Probe the cloud-style CORS allowance of the deployed edge for the local
 * renderer origins.
 *
 * A missing allowance is reported, never repaired: the deployed environment owns
 * its local debug CORS policy (`APP_ONLINE_DEV_SPEC.md` section 5).
 */
export async function probeCloudStyleCors({ edgeOrigin, rendererOrigins, timeoutMs = HEALTH_TIMEOUT_MS }) {
  const results = [];
  for (const origin of rendererOrigins) {
    try {
      const response = await fetch(`${edgeOrigin}/app/v3/api/news/channels`, {
        method: 'OPTIONS',
        redirect: 'follow',
        headers: {
          Origin: origin,
          'Access-Control-Request-Method': 'GET',
          'Access-Control-Request-Headers': 'authorization,access-token',
        },
        signal: AbortSignal.timeout(timeoutMs),
      });
      const allowOrigin = response.headers.get('access-control-allow-origin') ?? '';
      const allowed = allowOrigin === origin || allowOrigin === '*';
      results.push({
        origin,
        allowed,
        detail: allowed ? `HTTP ${response.status}` : `HTTP ${response.status} without Access-Control-Allow-Origin for ${origin}`,
      });
    } catch (error) {
      results.push({
        origin,
        allowed: false,
        detail: error instanceof Error ? error.message : String(error),
      });
    }
  }
  return results;
}

const HELP_TEXT = `SDKWork News online dev surface (pnpm prod)

Runs a local, live-reloading client against the already deployed
cloud.production environment. It starts client dev tooling only: no gateway,
worker, database, migration, seed, build, package, or deploy step runs.

Usage:
  pnpm prod [options]

Options:
  --oem-domain <domain>        start the verified OEM PC/H5 adaptive pair
                               directly against that binding's production edge
                               (or ${OEM_DOMAIN_ENV})
  --architecture <id>          pc | h5 | mini-program | flutter | browser | all,
                               or a comma-separated list (default: pc)
  --client-architecture <id>   alias of --architecture
  --api-origin <https origin>  confirm one declared fan-out edge (never repoints
                               the cloud.production profile)
  --browser-api-origin <https origin>
                               confirm the API base of the browser surfaces
  --same-origin-fanout         explicit fallback: renderer-origin bases plus a
                               dev-server proxy to the selected edge
  --port <port>                browser surface port; requires exactly one browser
                               surface
  --device <id>                Flutter target device (or ${FLUTTER_DEVICE_ENV})
  --dry-run                    print the resolved plan and start nothing
  --allow-unreachable          warn instead of failing when <edge>/healthz is down
  -h, --help                   show this help

OEM mode resolves only the explicit domain (never the catalog default), verifies
both domain-named surface configs and their separate public application tokens,
and starts PC + H5 behind the adaptive ingress. It does not combine with
--architecture, --port, --device, --api-origin, --browser-api-origin, or
--same-origin-fanout. --dry-run prints the verified OEM plan.

The session is pinned to deploymentProfile=cloud and environment=production;
the edge is declared by ${EDGE_ORIGIN_ENV} in etc/topology/cloud.production.env.
See docs/online-dev-contract.md.`;

function terminateChildren(children) {
  for (const child of children) {
    if (child.exitCode !== null || child.signalCode !== null) {
      continue;
    }
    try {
      child.kill('SIGTERM');
    } catch {
      // The child is already gone; nothing to reclaim.
    }
  }
}

async function main(argv) {
  const parsedOptions = parseProdArgs(argv);
  if (parsedOptions.help) {
    console.log(HELP_TEXT);
    return 0;
  }
  const oemDomain = trimmed(parsedOptions['oem-domain'] ?? process.env[OEM_DOMAIN_ENV]);
  if (oemDomain) {
    return runOemOnlineDev(parsedOptions, oemDomain, process.env);
  }
  const session = resolveProdSession({ argv, profileEnv: readOnlineProfileEnv() });
  if (session.help) {
    console.log(HELP_TEXT);
    return 0;
  }
  const { options, plan, warnings, edgeOrigin } = session;
  for (const warning of warnings) {
    console.warn(`[prod] warning: ${warning}`);
  }
  const lines = formatPlan(session);
  if (options['dry-run']) {
    console.log('[prod] resolved plan (dry run, nothing started)');
    for (const line of lines) {
      console.log(`[prod] ${line}`);
    }
    return 0;
  }

  const runnable = plan.filter((entry) => entry.runner);
  if (runnable.length === 0) {
    console.error('[prod] no surface of this selection has an automatable local runner; nothing was started.');
    for (const entry of plan) {
      if (entry.guidance) {
        console.error(`[prod] ${entry.surface.id}: ${entry.guidance}`);
      }
    }
    return 1;
  }
  if (plan.some((entry) => entry.kind === 'flutter')) {
    assertFlutterDevice(session.device);
    assertFlutterToolchain();
  }
  assertNoLiveSession();

  const reachability = await assertEdgeReachable(edgeOrigin, {
    allowUnreachable: options['allow-unreachable'],
  });
  if (reachability.tolerated) {
    console.warn(
      `[prod] warning: ${edgeOrigin}/healthz is unreachable (${reachability.detail}); `
      + 'continuing because --allow-unreachable was passed.',
    );
  }
  const browserEntries = plan.filter((entry) => entry.kind === 'vite');
  if (browserEntries.length > 0 && !options['same-origin-fanout']) {
    const probe = await probeCloudStyleCors({
      edgeOrigin,
      rendererOrigins: browserEntries.map((entry) => entry.rendererOrigin),
    });
    for (const result of probe) {
      if (!result.allowed) {
        console.warn(
          `[prod] warning: ${edgeOrigin} does not answer a CORS preflight for ${result.origin} (${result.detail}). `
          + 'Cloud-style debugging needs the deployed environment to allow this workstation origin; '
          + 'use --same-origin-fanout when it cannot.',
        );
      }
    }
  }

  console.log(`[prod] ${ONLINE_PROFILE_ID} against ${edgeOrigin} (development surface, not release evidence)`);
  for (const line of lines) {
    console.log(`[prod] ${line}`);
  }

  const children = [];
  let shuttingDown = false;

  const shutdown = (code) => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    terminateChildren(children);
    clearRecordedSession();
    process.exit(code);
  };

  for (const entry of runnable) {
    const child = spawn(entry.runner.command, entry.runner.args, {
      cwd: path.join(REPO_ROOT, entry.appRoot),
      env: { ...process.env, ...entry.env },
      stdio: 'inherit',
      windowsHide: true,
      shell: entry.runner.shell === true,
    });
    children.push(child);
    child.on('error', (error) => {
      console.error(`[prod] ${entry.surface.id}: failed to start (${error.message}).`);
      shutdown(1);
    });
    child.on('exit', (code, signal) => {
      if (shuttingDown) {
        return;
      }
      const failed = (code ?? 1) !== 0;
      console.log(`[prod] ${entry.surface.id} exited (${signal ?? code}).`);
      if (failed) {
        console.error('[prod] a surface failed; stopping the remaining surfaces.');
      }
      shutdown(failed ? (code ?? 1) : 0);
    });
  }

  // `pnpm stop` reads this registry and reclaims the supervisor, its children,
  // and the ports it owns (`APP_ONLINE_DEV_SPEC.md` section 6.5).
  const sessionRecord = () => ({
    owner: 'sdkwork-news-prod',
    repoRoot: canonicalRepositoryRoot(REPO_ROOT),
    supervisorPid: process.pid,
    childPids: children.map((child) => child.pid).filter((pid) => Number.isSafeInteger(pid)),
    profileId: ONLINE_PROFILE_ID,
    edgeOrigin,
    surfaces: plan.map((entry) => entry.surface.id),
    mode: options['same-origin-fanout'] ? 'same-origin-dev-server-fan-out' : 'cloud-edge-base',
  });
  writeRecordedSession(REPO_ROOT, sessionRecord());
  const heartbeat = setInterval(() => {
    try {
      writeRecordedSession(REPO_ROOT, sessionRecord());
    } catch {
      // A heartbeat that cannot be persisted must never take the session down;
      // `pnpm stop` falls back to the recorded supervisor pid and a stale record.
    }
  }, SESSION_HEARTBEAT_MS);
  heartbeat.unref();

  process.once('SIGINT', () => shutdown(0));
  process.once('SIGTERM', () => shutdown(0));
  return null;
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
const modulePath = path.resolve(fileURLToPath(import.meta.url));
const invoked = process.platform === 'win32'
  ? invokedPath.toLowerCase() === modulePath.toLowerCase()
  : invokedPath === modulePath;

if (invoked) {
  try {
    const code = await main(process.argv.slice(2));
    if (code !== null) {
      process.exitCode = code;
    }
  } catch (error) {
    console.error(`[prod] ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
