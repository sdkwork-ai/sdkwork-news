# Repository Guidelines

Read `../../AGENTS.md` first and resolve all standards through `../../../sdkwork-specs/`. This root owns the native WeChat mini-program client for SDKWork News.

Use `agent.app.config.json` for identity and release metadata, `specs/component.spec.json` for local ownership, and `etc/sdkwork.deployment.config.json` for deployment delegation. Runtime values belong to `config/mini-program/`, never the manifest.

## Architecture

- Business source lives in `packages/sdkwork-news-mp-*`; platform pages under `src/pages` and `src/subpackages` are thin projections.
- Feature packages depend on `@sdkwork/news-mp-core` ports. They must not call `wx.*`, attach auth headers, or execute raw business HTTP.
- `@sdkwork/news-mp-host` is the only place platform APIs are implemented.
- Route ids follow `<surface>.<domain>.<capability>.<screen>` and align with PC/H5/Flutter workflows.
- The tab bar renders only on tab-root pages; article detail lives in the `news` subpackage.

## Verification

```bash
pnpm --dir apps/sdkwork-news-mini-program typecheck
pnpm --dir apps/sdkwork-news-mini-program test
pnpm --dir apps/sdkwork-news-mini-program build:mini-program
```

Human review is required for public naming, security, platform app ids, release configuration, generated SDK ownership, and destructive operations.

<!-- SDKWORK-TENANT-IDENTITY-STANDARD: v1 -->
## Tenant Identity Is Server-Resolved (API_SPEC §10, FRONTEND_SPEC §6)

The caller's tenant and organization are resolved by the server from the verified credential.
A client does not choose them.

- A client MUST NOT supply `tenantId`, `organizationId`, `tenant_id`, `organization_id`,
  `X-Tenant-Id`, or an equivalent value to identify **the caller's own** tenant or organization.
  Ordinary business traffic is authenticated by `Authorization` and `Access-Token` alone; the
  server resolves ambient scope from those credentials. Passing the caller's own tenant id is a
  defect even when the server would verify it, because it creates a second tenant authority that
  disagrees across surfaces — a desktop WebView and a browser tab hold separate token stores — and
  then fails closed for reasons unrelated to the request.
- A client MUST NOT decode a JWT to obtain `tenant_id`, `organization_id`, `user_id`, or any
  authorization-bearing claim and send it as request context. A tenant value the server
  *projected* into a session response MAY be read for display, but it is not a credential.
- The only permitted client-supplied tenant and organization ids are **target** ids of an
  administration operation: tenant or organization CRUD, cross-tenant membership, installation or
  application provisioning, or an organization-scoped business resource the caller is explicitly
  authorized to act in. Those operations are `backend-admin` or platform scoped, declare a
  platform/cross-tenant permission, and are verified server-side; a caller lacking the permission
  is rejected with `40301`/`40303`, never silently defaulted to a scope.
- When a client cannot resolve a tenant projection, it MUST still send the request with its
  credential and let the server resolve scope or reject it. A client-side throw before dispatch is
  a defect: it makes routing, account-group selection, and mock accounts unreachable and surfaces
  as "the request was never sent".

Authority: `../../../sdkwork-specs/API_SPEC.md` section 10, `../../../sdkwork-specs/FRONTEND_SPEC.md` section 6.

Verification (from the repository root):

```bash
node ../../../sdkwork-specs/tools/check-api-operation-patterns.mjs --workspace .
node ../../../sdkwork-specs/tools/sync-agent-tenant-identity-standard.mjs --root . --check
```

The first fails when a protected contract declares a current-tenant selector; the second fails
when this block is out of date.
<!-- /SDKWORK-TENANT-IDENTITY-STANDARD: v1 -->
