# @sdkwork/news-sdk-workspace

Domain: content
Capability: news-sdk-workspace
Package type: sdk-family
Status: standard

This README is the SDKWork module entrypoint for `@sdkwork/news-sdk-workspace`. The machine-readable component contract is `specs/component.spec.json`; canonical standards are under `../../../sdkwork-specs/`.

## Public API

- `.`

## Required SDK Surface

- None declared in `specs/component.spec.json`.

## Configuration

Configuration keys, runtime entrypoints, and integration contracts are declared in `specs/component.spec.json`. Shared modules must receive configuration through typed bootstrap or service boundaries rather than reading host-local environment state directly.

## SaaS/Private/Local Behavior

This component follows the deployment and runtime rules referenced by its `canonicalSpecs` entries. SaaS, private, and local behavior must stay compatible with the relevant SDKWork specs before implementation changes are made.

## Security

Do not add secrets, live tokens, manual auth headers, or app-local credential handling to this module. Protected API and SDK access must use the generated SDK or approved service boundary declared in the component contract.

## Extension Points

Extension points are limited to public exports, runtime entrypoints, SDK clients, events, and config keys declared in `specs/component.spec.json`.

## Verification

- `powershell -NoProfile -Command "Get-Content specs/component.spec.json -Raw | ConvertFrom-Json | Out-Null"`

## Owner And Status

Owner and lifecycle status are tracked in `specs/component.spec.json`. Update that contract before changing public integration behavior.

<!-- sdkwork:sdk-docs:start -->
<!-- sdkwork-docs:hash=9d79860aefd6a80f2da61adbf8fb3c8b2fd22d4a5fc674366bd6a6fd43dae0bc template=1 -->
## SDK Capability Reference (Generated)

> Generated from `sdk-manifest.json`, `specs/component.spec.json`, and the family OpenAPI contract by `sdkwork-specs/tools/sync-sdk-docs.mjs`. Do not edit this block by hand; run the sync command after regenerating the SDK.

### Contract

| Fact | Value |
| --- | --- |
| Title | SDKWork News Open API SDK |
| SDK family | `sdkwork-news-sdk` |
| SDK owner | `sdkwork-news` |
| API authority | `sdkwork-news.open` |
| Surface | `open-api` |
| API prefix | `/open/v3/api` |
| Protocol | `http-openapi` |
| Auth | anonymous |
| Primary client | `see generated README` |
| License | `AGPL-3.0-or-later` |

### Resource Operations

| Resource | Action | HTTP | Auth | Call path | Summary |
| --- | --- | --- | --- | --- | --- |
| `news.items` | `list` | `GET /open/v3/api/news/items` | anonymous | `news.items.list` | News items.list |
| `news.items` | `retrieve` | `GET /open/v3/api/news/items/{itemId}` | anonymous | `news.items.retrieve` | News items.retrieve |
| `news.items.bySlug` | `retrieve` | `GET /open/v3/api/news/items/by_slug/{slug}` | anonymous | `news.items.bySlug.retrieve` | News items.bySlug.retrieve |
| `news.channels` | `list` | `GET /open/v3/api/news/channels` | anonymous | `news.channels.list` | News channels.list |
| `news.channels.feed` | `list` | `GET /open/v3/api/news/channels/{channelId}/feed` | anonymous | `news.channels.feed.list` | News channels.feed.list |
| `news.topics` | `list` | `GET /open/v3/api/news/topics` | anonymous | `news.topics.list` | News topics.list |
| `news.topics.items` | `list` | `GET /open/v3/api/news/topics/{topicId}/items` | anonymous | `news.topics.items.list` | News topics.items.list |
| `news.items.related` | `list` | `GET /open/v3/api/news/items/{itemId}/related` | anonymous | `news.items.related.list` | News items.related.list |
| `news.trending` | `list` | `GET /open/v3/api/news/trending` | anonymous | `news.trending.list` | News trending.list |
| `news.search` | `list` | `GET /open/v3/api/news/search` | anonymous | `news.search.list` | News search.list |
| `news.search.suggestions` | `list` | `GET /open/v3/api/news/search/suggestions` | anonymous | `news.search.suggestions.list` | News search.suggestions.list |
| `news.alerts.breaking` | `list` | `GET /open/v3/api/news/alerts/breaking` | anonymous | `news.alerts.breaking.list` | News alerts.breaking.list |
| `news.digests` | `list` | `GET /open/v3/api/news/digests` | anonymous | `news.digests.list` | News digests.list |
| `news.trust.item` | `retrieve` | `GET /open/v3/api/news/items/{itemId}/trust` | anonymous | `news.trust.item.retrieve` | News trust.item.retrieve |
| `news.factChecks` | `list` | `GET /open/v3/api/news/fact_checks` | anonymous | `news.factChecks.list` | News factChecks.list |
| `news.corrections` | `list` | `GET /open/v3/api/news/corrections` | anonymous | `news.corrections.list` | News corrections.list |
| `news.live.events` | `list` | `GET /open/v3/api/news/live/events` | anonymous | `news.live.events.list` | News live.events.list |
| `news.live.events` | `retrieve` | `GET /open/v3/api/news/live/events/{eventId}` | anonymous | `news.live.events.retrieve` | News live.events.retrieve |
| `news.live.updates` | `list` | `GET /open/v3/api/news/live/events/{eventId}/updates` | anonymous | `news.live.updates.list` | News live.updates.list |
| `news.entities.items` | `list` | `GET /open/v3/api/news/entities/{entityType}/{entityId}/items` | anonymous | `news.entities.items.list` | News entities.items.list |
| `news.entities.events` | `list` | `GET /open/v3/api/news/entities/{entityType}/{entityId}/events` | anonymous | `news.entities.events.list` | News entities.events.list |

### Language Packages

| Language | Package | Install | Workspace | Status |
| --- | --- | --- | --- | --- |
| TypeScript | `@sdkwork/news-sdk` | `npm install @sdkwork/news-sdk` | `sdkwork-news-sdk-typescript` | materialized |

### Dependency SDKs

No dependency SDKs declared (`sdkDependencies: []`).

### Agent And Machine Entrypoints

- [AGENTS.md](AGENTS.md) — agent integration guide
- [sdk-capabilities.json](sdk-capabilities.json) — machine-readable capability index
- [news-sdk-integration/SKILL.md](skills/news-sdk-integration/SKILL.md) — integration skill (declared in [skills/README.md](skills/README.md))
- Generated language READMEs: `sdkwork-news-sdk-typescript/generated/server-openapi/README.md`

### Regenerate And Verify

Run from the repository root:

```bash
node sdks/sdkwork-news-sdk/bin/generate-sdk.mjs
node ../sdkwork-specs/tools/sync-sdk-docs.mjs --repo .
node ../sdkwork-specs/tools/check-sdk-docs-standard.mjs --repo .
```

### License

`AGPL-3.0-or-later` — see repository [LICENSE](../../LICENSE).
<!-- sdkwork:sdk-docs:end -->
