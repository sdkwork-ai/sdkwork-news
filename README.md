# sdkwork-news
repository-kind: application

SDKWork news domain workspace.

This repository owns news contracts, open/app/backend API surfaces, SDK generation inputs, Rust service and SQLx repository crates, route metadata crates, and PC React news workspace logic.

## Project Structure

- `apis/`: authored and materialized News OpenAPI inputs for open-api, app-api, and backend-api surfaces.
- `apps/`: client application roots — PC browser workspace, H5 mobile web, native WeChat mini program, Flutter mobile, and shared cross-client packages.
- `crates/`: Rust service, repository-sqlx, and route crates.
- `sdks/`: generated SDK family workspaces and SDK ownership manifests.
- `jobs/`: job definitions and schedules when News background processing is added.
- `tools/`: deterministic OpenAPI, SDK, schema validation, and browser QA tooling.
- `plugins/`: runtime/application plugins owned by this repository when added.
- `examples/`: runnable or copyable API/SDK examples.
- `etc/`: deployment configuration authority.
- `config/`: safe checked-in runtime templates and schemas.
- `deployments/`: deployment descriptors and release handoff docs.
- `scripts/`: thin build, verification, generation, and migration entrypoints.
- `docs/`: architecture notes, plans, and runbooks.
- `tests/`: cross-package/static/integration verification fixtures.

## Client Surfaces

| Surface | Root | Run |
| --- | --- | --- |
| PC web | `apps/sdkwork-news-pc` | `pnpm --dir apps/sdkwork-news-pc dev` |
| H5 web | `apps/sdkwork-news-h5` | `pnpm --dir apps/sdkwork-news-h5 dev` |
| WeChat mini program | `apps/sdkwork-news-mini-program` | `pnpm --dir apps/sdkwork-news-mini-program build:mini-program` |
| Flutter mobile | `apps/sdkwork-news-flutter-mobile` | `node tools/run-news-flutter.mjs test` |

The product is news-first: the feed, ranking, topic discovery, search, and
source-backed article reading are the primary path on every surface. Assistant,
AI curation, and account capabilities remain available without displacing the
home feed.

Article reading is integrated with SDKWork Comments on every client. Browsers and
Flutter use the generated Comments app SDK behind a repository port; the mini
program consumes the shared comments service. Comment threads use the news item id
as the `ownerId`, and all clients render loading, empty, unavailable, error,
pagination, reply, like, submit, and delete states.

## Rust Crate Responsibilities

- `crates/sdkwork-content-news-service`: News business service contracts, domain models, and use-case rules.
- `crates/sdkwork-content-news-repository-sqlx`: SQLx persistence, migrations, table catalog, and repository implementation contracts.
- `crates/sdkwork-routes-news-open-api`: News open-api route metadata.
- `crates/sdkwork-routes-news-app-api`: News app-api route metadata.
- `crates/sdkwork-routes-news-backend-api`: News backend-api route metadata.

## SDKWork Documentation Contract

Domain: content
Capability: news-workspace
Package type: rust-crate
Status: standard

### Public API

Public exports are declared in `specs/component.spec.json` under `contracts.publicExports`.

### Required SDK Surface

- None declared in `specs/component.spec.json`.

### Configuration

Configuration keys and runtime entrypoints are declared in `specs/component.spec.json`.

### SaaS/Private/Local Behavior

This module follows the canonical standards linked from `specs/component.spec.json`, including deployment and runtime configuration rules where applicable.

### Security

Do not add secrets, live tokens, manual auth headers, or app-local credential handling to this module.

### Extension Points

Extension points are limited to declared public exports, runtime entrypoints, SDK clients, events, and config keys.

### Verification

- `pnpm typecheck`

### Owner And Status

Owner and lifecycle status are tracked in `specs/component.spec.json`.

## Documentation Canon

- [docs/README.md](docs/README.md)
- [docs/product/prd/PRD.md](docs/product/prd/PRD.md)
- [docs/architecture/tech/TECH_ARCHITECTURE.md](docs/architecture/tech/TECH_ARCHITECTURE.md)

## Application Roots

- [apps directory index](apps/README.md)

<!-- sdkwork:open-source:start -->
## License

This repository is licensed under `AGPL-3.0-or-later`; see [LICENSE](LICENSE). When a `COMMERCIAL-LICENSE.md` file is present, it governs commercial licensing terms.

SDK integration documentation starts at [sdks/README.md](sdks/README.md). Family-level agent guides live at `sdks/<family>/AGENTS.md` with machine-readable capability indexes at `sdks/<family>/sdk-capabilities.json`.
<!-- sdkwork:open-source:end -->
