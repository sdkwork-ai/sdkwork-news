# @sdkwork/news-app-sdk-workspace

Domain: content
Capability: news-app-sdk-workspace
Package type: sdk-family
Status: standard

This README is the SDKWork module entrypoint for `@sdkwork/news-app-sdk-workspace`. The machine-readable component contract is `specs/component.spec.json`; canonical standards are under `../../../sdkwork-specs/`.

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
<!-- sdkwork-docs:hash=343635dd2ef780778c4ae5b109dfcaf225b8008301c019a2af479298ff2dff14 template=1 -->
## SDK Capability Reference (Generated)

> Generated from `sdk-manifest.json`, `specs/component.spec.json`, and the family OpenAPI contract by `sdkwork-specs/tools/sync-sdk-docs.mjs`. Do not edit this block by hand; run the sync command after regenerating the SDK.

### Contract

| Fact | Value |
| --- | --- |
| Title | SDKWork News App API SDK |
| SDK family | `sdkwork-news-app-sdk` |
| SDK owner | `sdkwork-news` |
| API authority | `sdkwork-news.app` |
| Surface | `app-api` |
| API prefix | `/app/v3/api` |
| Protocol | `http-openapi` |
| Auth | anonymous, dual-token |
| Primary client | `see generated README` |
| License | `AGPL-3.0-or-later` |

### Resource Operations

| Resource | Action | HTTP | Auth | Call path | Summary |
| --- | --- | --- | --- | --- | --- |
| `news.categories` | `list` | `GET /app/v3/api/news/categories` | anonymous | `news.categories.list` | News categories.list |
| `news.items` | `list` | `GET /app/v3/api/news/items` | anonymous | `news.items.list` | News items.list |
| `news.items` | `retrieve` | `GET /app/v3/api/news/items/{itemId}` | anonymous | `news.items.retrieve` | News items.retrieve |
| `news.items.bySlug` | `retrieve` | `GET /app/v3/api/news/items/by_slug/{slug}` | anonymous | `news.items.bySlug.retrieve` | News items.bySlug.retrieve |
| `news.overview` | `retrieve` | `GET /app/v3/api/news/overview` | dual-token | `news.overview.retrieve` | News overview.retrieve |
| `news.channels` | `list` | `GET /app/v3/api/news/channels` | anonymous | `news.channels.list` | News channels.list |
| `news.channels.feed` | `list` | `GET /app/v3/api/news/channels/{channelId}/feed` | anonymous | `news.channels.feed.list` | News channels.feed.list |
| `news.topics` | `list` | `GET /app/v3/api/news/topics` | dual-token | `news.topics.list` | News topics.list |
| `news.topics.items` | `list` | `GET /app/v3/api/news/topics/{topicId}/items` | dual-token | `news.topics.items.list` | News topics.items.list |
| `news.feed.personalized` | `list` | `GET /app/v3/api/news/feed/personalized` | dual-token | `news.feed.personalized.list` | News feed.personalized.list |
| `news.items.related` | `list` | `GET /app/v3/api/news/items/{itemId}/related` | anonymous | `news.items.related.list` | News items.related.list |
| `news.trending` | `list` | `GET /app/v3/api/news/trending` | anonymous | `news.trending.list` | News trending.list |
| `news.search` | `list` | `GET /app/v3/api/news/search` | anonymous | `news.search.list` | News search.list |
| `news.search.suggestions` | `list` | `GET /app/v3/api/news/search/suggestions` | dual-token | `news.search.suggestions.list` | News search.suggestions.list |
| `news.events` | `create` | `POST /app/v3/api/news/events` | dual-token | `news.events.create` | News events.create |
| `news.favorites` | `list` | `GET /app/v3/api/news/favorites` | dual-token | `news.favorites.list` | News favorites.list |
| `news.favorites` | `create` | `POST /app/v3/api/news/items/{itemId}/favorites` | dual-token | `news.favorites.create` | News favorites.create |
| `news.favorites` | `delete` | `DELETE /app/v3/api/news/items/{itemId}/favorites` | dual-token | `news.favorites.delete` | News favorites.delete |
| `news.reactions` | `update` | `PUT /app/v3/api/news/items/{itemId}/reactions` | dual-token | `news.reactions.update` | News reactions.upsert |
| `news.comments` | `list` | `GET /app/v3/api/news/items/{itemId}/comments` | dual-token | `news.comments.list` | News comments.list |
| `news.comments` | `create` | `POST /app/v3/api/news/items/{itemId}/comments` | dual-token | `news.comments.create` | News comments.create |
| `news.reports` | `create` | `POST /app/v3/api/news/reports` | dual-token | `news.reports.create` | News reports.create |
| `news.feedback` | `create` | `POST /app/v3/api/news/feedback` | dual-token | `news.feedback.create` | News feedback.create |
| `news.history` | `list` | `GET /app/v3/api/news/history` | dual-token | `news.history.list` | News history.list |
| `news.follows` | `list` | `GET /app/v3/api/news/follows` | dual-token | `news.follows.list` | News follows.list |
| `news.follows` | `create` | `POST /app/v3/api/news/follows` | dual-token | `news.follows.create` | News follows.create |
| `news.follows` | `delete` | `DELETE /app/v3/api/news/follows/{followId}` | dual-token | `news.follows.delete` | News follows.delete |
| `news.interests` | `list` | `GET /app/v3/api/news/interests` | dual-token | `news.interests.list` | News interests.list |
| `news.interests` | `update` | `PUT /app/v3/api/news/interests` | dual-token | `news.interests.update` | News interests.upsert |
| `news.notification.subscriptions` | `list` | `GET /app/v3/api/news/notification/subscriptions` | dual-token | `news.notification.subscriptions.list` | News notification.subscriptions.list |
| `news.notification.subscriptions` | `update` | `PUT /app/v3/api/news/notification/subscriptions` | dual-token | `news.notification.subscriptions.update` | News notification.subscriptions.upsert |
| `news.notification.subscriptions` | `delete` | `DELETE /app/v3/api/news/notification/subscriptions/{subscriptionId}` | dual-token | `news.notification.subscriptions.delete` | News notification.subscriptions.delete |
| `news.alerts.breaking` | `list` | `GET /app/v3/api/news/alerts/breaking` | dual-token | `news.alerts.breaking.list` | News alerts.breaking.list |
| `news.digests` | `list` | `GET /app/v3/api/news/digests` | dual-token | `news.digests.list` | News digests.list |
| `news.trust.item` | `retrieve` | `GET /app/v3/api/news/items/{itemId}/trust` | dual-token | `news.trust.item.retrieve` | News trust.item.retrieve |
| `news.factChecks` | `list` | `GET /app/v3/api/news/fact_checks` | dual-token | `news.factChecks.list` | News factChecks.list |
| `news.corrections` | `list` | `GET /app/v3/api/news/corrections` | dual-token | `news.corrections.list` | News corrections.list |
| `news.live.events` | `list` | `GET /app/v3/api/news/live/events` | dual-token | `news.live.events.list` | News live.events.list |
| `news.live.events` | `retrieve` | `GET /app/v3/api/news/live/events/{eventId}` | dual-token | `news.live.events.retrieve` | News live.events.retrieve |
| `news.live.updates` | `list` | `GET /app/v3/api/news/live/events/{eventId}/updates` | dual-token | `news.live.updates.list` | News live.updates.list |

### Language Packages

| Language | Package | Install | Workspace | Status |
| --- | --- | --- | --- | --- |
| TypeScript | `@sdkwork/news-app-sdk` | `npm install @sdkwork/news-app-sdk` | `sdkwork-news-app-sdk-typescript` | materialized |

### Dependency SDKs

No dependency SDKs declared (`sdkDependencies: []`).

### Agent And Machine Entrypoints

- [AGENTS.md](AGENTS.md) — agent integration guide
- [sdk-capabilities.json](sdk-capabilities.json) — machine-readable capability index
- [news-app-sdk-integration/SKILL.md](skills/news-app-sdk-integration/SKILL.md) — integration skill (declared in [skills/README.md](skills/README.md))
- Generated language READMEs: `sdkwork-news-app-sdk-typescript/generated/server-openapi/README.md`

### Regenerate And Verify

Run from the repository root:

```bash
node sdks/sdkwork-news-app-sdk/bin/generate-sdk.mjs
node ../sdkwork-specs/tools/sync-sdk-docs.mjs --repo .
node ../sdkwork-specs/tools/check-sdk-docs-standard.mjs --repo .
```

### License

`AGPL-3.0-or-later` — see repository [LICENSE](../../LICENSE).
<!-- sdkwork:sdk-docs:end -->
