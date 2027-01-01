# Online dev contract (`pnpm prod`)

Status: normative for this repository. Authority: `APP_ONLINE_DEV_SPEC.md`
(the whole runtime matrix), `PNPM_SCRIPT_SPEC.md` section 3.1 (the
browser-surface face), `APP_RUNTIME_ENV_SPEC.md` (per-surface env
materialization), `IAM_CREDENTIAL_ENTRY_SPEC.md` section 4 (credential classes).

`pnpm prod` is the single governed development command that runs a local,
live-reloading client against an **already deployed** production environment. It
exists to reproduce a production-only defect without building, packaging,
mutating, or deploying anything.

It is pinned to `deploymentProfile = cloud` and `environment = production`
through the root script itself:

```bash
pnpm prod -- --architecture all --dry-run
pnpm prod -- --oem-domain birdcoder.com --dry-run
```

## 1. What it starts and what it never starts

Starts: the client dev tooling of the selected runtime target only (Vite dev
server for `pc`/`h5`, `flutter run` for `flutter`).

Never starts or performs: local API gateway, cloud gateway, worker, database,
migration, seed, build, package, release, deploy, or any mutation of a deployed
environment. A `prod` session is **not** release, deploy, or packaging evidence.

## 2. Selected edge (one authority per session)

The `cloud.production` profile declares the only allowed edges
(`etc/topology/overrides/cloud.production.env`, materialized into
`etc/topology/cloud.production.env`):

| Carrier | Role |
| --- | --- |
| `SDKWORK_NEWS_WEB_DEV_API_PROXY_TARGET` | primary edge of the session |
| `SDKWORK_NEWS_WEB_DEV_API_PROXY_TARGETS` | allow-list (`--api-origin` / `--browser-api-origin` may only confirm one of these) |

Rules:

- Values are **domain-only HTTPS origins**: no loopback, no port, no
  credentials, no path, query, or fragment. The launcher rejects anything else
  before a surface starts.
- The carriers are development-only. No build, release, or deploy artifact reads
  them, so no built bundle can inherit a workstation origin.
- `--api-origin` / `--browser-api-origin` **confirm** a declared edge. They can
  never repoint the profile or introduce a second authority; an undeclared value
  fails closed before anything starts.
- One session has one selected edge. Mixing edges across surfaces in one session
  is not supported.

The news clients resolve `<edge>` and append their own `/app/v3/api` (or
`/backend/v3/api`) prefix, exactly like the deployed cloud client.

## 3. Command surface

| Flag | Meaning |
| --- | --- |
| `--architecture <id>` | `pc`, `h5`, `mini-program`, `flutter`, `browser`, `all`, or a comma-separated list. Default `pc`. `all` selects every target with an automatable local runner. |
| `--client-architecture <id>` | alias of `--architecture` |
| `--api-origin <https origin>` | confirm one declared edge |
| `--browser-api-origin <https origin>` | confirm the API base of the browser surfaces |
| `--same-origin-fanout` | explicit fallback transport: renderer-origin bases plus a dev-server proxy to the selected edge |
| `--port <port>` | browser surface port; requires exactly one browser surface |
| `--device <id>` | Flutter target device (fallback `SDKWORK_NEWS_FLUTTER_DEVICE`) |
| `--dry-run` | print the resolved plan (profile, edge, per-target runner, injected keys) and start nothing |
| `--allow-unreachable` | warn instead of failing when `<edge>/healthz` is down (offline diagnosis only) |
| `-h`, `--help` | usage |

`--port` is validated against `SDKWORK_NEWS_PC_INTERNAL_DEV_PORT` /
`SDKWORK_NEWS_H5_INTERNAL_DEV_PORT` in the same profile; the defaults are `5577`
(`pc`) and `5578` (`h5`).

## 4. Runtime target matrix

| Runtime target | Local runner | Edge injection | Fail-closed behavior |
| --- | --- | --- | --- |
| `pc` | Vite dev server on `http://127.0.0.1:5577` (`--host 127.0.0.1 --strictPort --mode cloud.production`) | Renderer env: every client URL points at `<edge>`; cloud style by default | Missing Vite install or a busy port fails the surface; the session stops |
| `h5` | Vite dev server on `http://127.0.0.1:5578`, same flags | Same renderer env as `pc` | Same as `pc` |
| `mini-program` | WeChat DevTools opens `apps/sdkwork-news-mini-program` (manual) | Not automatable in this repository: the mini-program bootstrap compiles a fixed profile from `src/bootstrap/environment.ts` and does not read a generated overlay | `pnpm prod --architecture mini-program` prints the manual step and starts nothing (non-zero exit); it never pretends to have pinned the edge |
| `flutter` | `flutter run -d <device>` in `apps/sdkwork-news-flutter-mobile` | Compile-time `--dart-define` values only (never a source file): `<edge>`, `<edge>/app/v3/api`, profile id, `cloud`, `production` | Missing `--device`, missing `flutter` toolchain, or no device fails closed with guidance |

`all` selects `pc`, `h5`, and `flutter` (every automatable runner) and never the
manual `mini-program` target, so a bulk selection can never hide a manual step.

### Mini-program gap (explicit)

The mini-program root ships committed profile JSON under
`apps/sdkwork-news-mini-program/config/mini-program/` and a fixed
`ACTIVE_MINI_PROGRAM_PROFILE` in `src/bootstrap/environment.ts`; no code path
reads a per-session overlay. `APP_RUNTIME_ENV_SPEC.md` section 3.1 requires a
generated `EnvConfig` module (committed default + regenerated per build) before a
packaged surface can be pointed at a lifecycle environment. That module does not
exist yet, so the target is declared `manual` here instead of being faked.
Remote debugging setup in DevTools ("skip legal domain verification") is a
workstation setting and never part of this contract.

## 5. Transport modes

**Cloud-edge-base (default).** The browser document is served from
`http://127.0.0.1:<port>` but every API call targets `<edge>`, exactly like the
deployed client. This requires the deployed environment to allow the workstation
origin in its **local debug CORS allow-list** (`GATEWAY_CORS_LOCAL_DEBUG_ORIGINS`
or the admin-managed CORS policy). The session probes one CORS preflight for each
renderer origin and **warns** when the allowance is missing; it never widens the
deployed policy.

**`--same-origin-fanout` (explicit fallback).** For deployments that cannot
allow a workstation origin: the renderer keeps its own origin as the API base and
`SDKWORK_DEV_API_PROXY_TARGET` makes the Vite dev server (`tools/dev-server-config.mjs`)
fan every canonical API prefix (`/api`, `/app/v3/api`, `/backend/v3/api`,
`/im/v3/api`, `/open/v3/api`) plus `/healthz`, `/livez`, `/metrics`,
`/openapi.json`, and `/readyz` out to the selected edge. The prefix set mirrors
the dev-ingress matcher (`matchCanonicalApiPath` in `@sdkwork/app-topology`). The
mode warns at startup, is opt-in only, and never changes the lifecycle identity
or the selected edge.

`pnpm dev` and `pnpm dev:cloud` do **not** set
`SDKWORK_DEV_API_PROXY_TARGET`: those lifecycles are served through the
`sdkwork-app` development ingress, which owns its own fan-out, so no Vite-side
proxy is installed (the helper returns `undefined`).

## 6. Injected lifecycle identity

The committed client profile (`apps/sdkwork-news-pc/.env.cloud.production`,
`apps/sdkwork-news-h5/.env.cloud.production`) carries the public application
access token and the generic identity keys. The online dev session adds the
application-prefixed identity keys the news resolvers actually read, so a
lifecycle environment is never inferred from the Vite mode string:

| Key | Value |
| --- | --- |
| `VITE_SDKWORK_DEPLOYMENT_PROFILE`, `VITE_SDKWORK_NEWS_DEPLOYMENT_PROFILE` | `cloud` |
| `VITE_SDKWORK_ENVIRONMENT`, `VITE_SDKWORK_NEWS_ENVIRONMENT` | `production` |
| `VITE_SDKWORK_PROFILE_ID`, `VITE_SDKWORK_NEWS_PROFILE_ID` | `cloud.production` |
| `VITE_SDKWORK_RUNTIME_TARGET`, `VITE_SDKWORK_NEWS_RUNTIME_TARGET` | `browser` |
| `VITE_SDKWORK_NEWS_DEMO_MODE` | `false` (a production client never runs demo services) |
| `VITE_SDKWORK_NEWS_APPLICATION_PUBLIC_HTTP_URL` | selected base (edge, or renderer origin in fan-out mode) |
| `VITE_SDKWORK_NEWS_PLATFORM_API_GATEWAY_HTTP_URL` | selected base |
| `VITE_SDKWORK_IAM_APPLICATION_PUBLIC_HTTP_URL` | selected base |
| `VITE_SDKWORK_COMMENTS_APPLICATION_PUBLIC_HTTP_URL` | selected base |
| `SDKWORK_DEV_API_PROXY_TARGET` | selected edge — **fan-out mode only** |

Flutter receives the equivalent values as `--dart-define` arguments
(`SDKWORK_ENV`, `SDKWORK_ENVIRONMENT`, `SDKWORK_DEPLOYMENT_PROFILE`,
`SDKWORK_PROFILE_ID`, `SDKWORK_RUNTIME_TARGET`, `SDKWORK_NEWS_DEMO_MODE`,
`SDKWORK_APPLICATION_PUBLIC_HTTP_URL`, `SDKWORK_AGENTS_APP_API_URL`,
`SDKWORK_IAM_APP_API_URL`, `SDKWORK_MCP_APP_API_URL`).

## 7. Credential posture

- A session never embeds a fixture, generated, or local bootstrap **session**
  token. A production lifecycle environment accepts a provisioned credential
  from a private secret source or an interactive IAM login.
- The renderer carries the **public application access token** (SaaS isolation
  material, not a session credential) that the first credential-entry request
  needs: both browser roots wire `@sdkwork/iam-credential-entry/vite`
  (`createSdkworkPublicApplicationAccessTokenVitePlugin`, plus the
  development-only bootstrap handoff), and `@sdkwork/news-account-runtime`
  initializes the credential-entry token manager before sign-in. User
  authorization stays an interactive IAM login.
- A provisioned token from a private secret source overrides the committed
  profile value: export `SDKWORK_ACCESS_TOKEN` before `pnpm prod` and the
  session injects that value instead. The resolved plan prints the source
  (`public application access token from process-env | committed-profile`).
- The session never registers applications, provisions credentials, or seeds
  data as a side effect of starting a client, and never widens a deployed CORS
  allow-list.

### 7.1 Profile placeholder anchor

The committed `cloud.production` client profiles of this repository were
materialized without `SDKWORK_DEPLOY_APPLICATION_ID`, so their
`SDKWORK_ACCESS_TOKEN` carries the literal `app_id` placeholder
`__SDKWORK_DEPLOY_APPLICATION_ID__`. The wiring above is correct, but a
placeholder token is rejected by the deployed IAM with `40103
invalid or expired IAM access token`, so sign-in cannot succeed until a
materialized token is supplied:

```bash
SDKWORK_DEPLOY_APPLICATION_ID=<installation deploy application id> \
  node ../sdkwork-specs/tools/materialize-client-env.mjs --root . --environment production
```

or, without touching a committed file, export the provisioned token:

```bash
SDKWORK_ACCESS_TOKEN=<materialized public application access token> pnpm prod --same-origin-fanout
```

## 8. Session lifecycle

- The session records itself in the shared private runtime state
  (`<runtime-state>/sdkwork/sdkwork-app/<repo>-<hash>/development-session.json`)
  with its supervisor pid, child pids, edge, profile, and surfaces, and
  heartbeats every 2 s.
- `pnpm stop` (`sdkwork-app stop`) reclaims exactly that session: the supervisor
  tree and its recorded children. It never touches deployed services.
- A second `pnpm prod` refuses to start while a live session is recorded and
  points at `pnpm stop`.
- `Ctrl+C` ends the session, kills the client dev servers, and removes the
  session record.

## 9. Fail-closed branches

| Condition | Behavior |
| --- | --- |
| `--deployment-profile` != `cloud`, `--environment` != `production` | refuse: `prod` is pinned |
| `--architecture` unknown | refuse, listing the supported ids |
| `--api-origin` / `--browser-api-origin` undeclared or not a domain-only HTTPS origin | refuse before any surface starts |
| `--same-origin-fanout` together with `--browser-api-origin` | refuse (mutually exclusive transports) |
| `--port` with more than one (or zero) browser surface | refuse |
| `<edge>` profile carrier missing or malformed | refuse |
| `<edge>/healthz` unreachable | refuse unless `--allow-unreachable` (which warns) |
| Flutter selected without a device | refuse with device guidance |
| Selection has no automatable runner (for example `mini-program` alone) | print the manual step, start nothing, non-zero exit |
| A live development session is already recorded | refuse and point at `pnpm stop` |

## 10. OEM-selected online development

`pnpm prod -- --oem-domain <domain>` (or `SDKWORK_OEM_DOMAIN=<domain> pnpm
prod`) is the governed way to run the PC and H5 applications as a named OEM
against that binding's already deployed production environment. The domain is
the only selector: the catalog default, a binding key, and
`VITE_SDKWORK_OEM` are never accepted as substitutes.

```bash
pnpm prod -- --oem-domain birdcoder.com
pnpm prod -- --oem-domain birdcoder.com --dry-run
SDKWORK_OEM_DOMAIN=birdcoder.com pnpm prod
```

The launcher resolves the domain through `oem-binding.mjs`, requires the
binding to be release-enabled, and pins the session to `cloud.production`. For
the selected binding it verifies the domain-named PC and H5 files below before
starting either renderer:

- `etc/oem/<key>/config/<domain>/<domain>.sdkwork-news-pc.cloud.production.env`
- `etc/oem/<key>/config/<domain>/<domain>.sdkwork-news-h5.cloud.production.env`

Each file is checked against its manifest and the selected binding. Its OEM
key, primary domain, lifecycle, API edge, application origin, surface, and
public application access token claims must agree. The two surfaces keep their
own deploy-application anchors and tokens; the session never applies the PC
token to H5 or the reverse. These are local renderer overlays only. The
committed default-brand `.env.<profile>` files and topology carriers are never
rewritten. Missing or stale OEM materialization fails before startup and names
the `oem-build-context.mjs --oem-domain <domain>` command that fixes it.

OEM mode starts the complete declared PC/H5 adaptive pair behind
`http://127.0.0.1:5575` by default: the PC Vite renderer listens internally on
`5577`, the H5 renderer on `5578`, and the adaptive ingress routes desktop
classes to PC and mobile classes to H5. Both renderers must become ready. A
busy ingress/renderer port, startup failure, readiness failure, or later
renderer exit stops the session; it never serves one device class from the
other renderer.

OEM mode uses the selected binding's `production.apiBaseUrl` directly as the
browser API base (for `birdcoder.com`, `https://api.birdcoder.com`). The local
entry remains the document origin, so the deployed production CORS policy must
allow that workstation origin; the launcher probes and reports a missing
allowance without modifying the deployed policy. The OEM command does not
combine with `--architecture`, `--port`, `--device`, `--api-origin`,
`--browser-api-origin`, or the same-origin fan-out fallback. Those flags remain
available to the ordinary pinned-profile plan when no OEM domain is selected.

The OEM `--dry-run` plan prints the binding key/domain, profile, edge,
application origin, both verified surface-config paths, adaptive entry, and
each renderer's root and port without printing a token, starting a process, or
making a network request. A real session checks `<edge>/healthz`, records the
supervisor/renderer pids and OEM identity in the shared development-session
registry, and removes only its local session on stop. It remains development
evidence and is never release, deploy, or packaging evidence.

## 11. Verification

```bash
node ../sdkwork-specs/tools/check-online-dev-standard.mjs --root .
node --test tests/news-online-dev.test.mjs
node tools/news-online-dev.mjs --architecture all --dry-run
node tools/news-online-dev.mjs --oem-domain birdcoder.com --dry-run
```

The dry-run plan lists every shipped runtime target and the exact injected keys;
it is the runtime evidence this contract asks for. A cloud-style session is
proven additionally by the browser calling the declared edge directly and by the
edge's preflight answering the renderer origin in `Access-Control-Allow-Origin`.
