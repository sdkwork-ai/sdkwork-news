# @sdkwork/news-backend-sdk-workspace

Domain: content
Capability: news-backend-sdk-workspace
Package type: sdk-family
Status: standard

This README is the SDKWork module entrypoint for `@sdkwork/news-backend-sdk-workspace`. The machine-readable component contract is `specs/component.spec.json`; canonical standards are under `../../../sdkwork-specs/`.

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
<!-- sdkwork-docs:hash=c98583660d4700dd483a81b9e4be522d0cb76c46cb3afc7998189b151862ec06 template=1 -->
## SDK Capability Reference (Generated)

> Generated from `sdk-manifest.json`, `specs/component.spec.json`, and the family OpenAPI contract by `sdkwork-specs/tools/sync-sdk-docs.mjs`. Do not edit this block by hand; run the sync command after regenerating the SDK.

### Contract

| Fact | Value |
| --- | --- |
| Title | SDKWork News Backend API SDK |
| SDK family | `sdkwork-news-backend-sdk` |
| SDK owner | `sdkwork-news` |
| API authority | `sdkwork-news.backend` |
| Surface | `backend-api` |
| API prefix | `/backend/v3/api` |
| Protocol | `http-openapi` |
| Auth | dual-token |
| Primary client | `see generated README` |
| License | `AGPL-3.0-or-later` |

### Resource Operations

| Resource | Action | HTTP | Auth | Call path | Summary |
| --- | --- | --- | --- | --- | --- |
| `news.categories.management` | `list` | `GET /backend/v3/api/news/categories` | dual-token | `news.categories.management.list` | News categories.management.list |
| `news.categories` | `create` | `POST /backend/v3/api/news/categories` | dual-token | `news.categories.create` | News categories.create |
| `news.categories` | `update` | `PATCH /backend/v3/api/news/categories/{categoryId}` | dual-token | `news.categories.update` | News categories.update |
| `news.categories` | `delete` | `DELETE /backend/v3/api/news/categories/{categoryId}` | dual-token | `news.categories.delete` | News categories.delete |
| `news.items.management` | `list` | `GET /backend/v3/api/news/items` | dual-token | `news.items.management.list` | News items.management.list |
| `news.items` | `create` | `POST /backend/v3/api/news/items` | dual-token | `news.items.create` | News items.create |
| `news.items` | `update` | `PATCH /backend/v3/api/news/items/{itemId}` | dual-token | `news.items.update` | News items.update |
| `news.items` | `delete` | `DELETE /backend/v3/api/news/items/{itemId}` | dual-token | `news.items.delete` | News items.delete |
| `news.items` | `publish` | `POST /backend/v3/api/news/items/{itemId}/publish` | dual-token | `news.items.publish` | News items.publish |
| `news.items` | `schedule` | `POST /backend/v3/api/news/items/{itemId}/schedule` | dual-token | `news.items.schedule` | News items.schedule |
| `news.items` | `archive` | `POST /backend/v3/api/news/items/{itemId}/archive` | dual-token | `news.items.archive` | News items.archive |
| `news.items` | `feature` | `POST /backend/v3/api/news/items/{itemId}/feature` | dual-token | `news.items.feature` | News items.feature |
| `news.items.editorialReadiness` | `retrieve` | `GET /backend/v3/api/news/items/{itemId}/editorial_readiness` | dual-token | `news.items.editorialReadiness.retrieve` | News items.editorialReadiness.retrieve |
| `news.sources.management` | `list` | `GET /backend/v3/api/news/sources` | dual-token | `news.sources.management.list` | News sources.management.list |
| `news.sources` | `create` | `POST /backend/v3/api/news/sources` | dual-token | `news.sources.create` | News sources.create |
| `news.sources` | `update` | `PATCH /backend/v3/api/news/sources/{sourceId}` | dual-token | `news.sources.update` | News sources.update |
| `news.sources` | `delete` | `DELETE /backend/v3/api/news/sources/{sourceId}` | dual-token | `news.sources.delete` | News sources.delete |
| `news.authors.management` | `list` | `GET /backend/v3/api/news/authors` | dual-token | `news.authors.management.list` | News authors.management.list |
| `news.authors` | `create` | `POST /backend/v3/api/news/authors` | dual-token | `news.authors.create` | News authors.create |
| `news.authors` | `update` | `PATCH /backend/v3/api/news/authors/{authorId}` | dual-token | `news.authors.update` | News authors.update |
| `news.authors` | `delete` | `DELETE /backend/v3/api/news/authors/{authorId}` | dual-token | `news.authors.delete` | News authors.delete |
| `news.channels.management` | `list` | `GET /backend/v3/api/news/channels` | dual-token | `news.channels.management.list` | News channels.management.list |
| `news.channels` | `create` | `POST /backend/v3/api/news/channels` | dual-token | `news.channels.create` | News channels.create |
| `news.channels` | `update` | `PATCH /backend/v3/api/news/channels/{channelId}` | dual-token | `news.channels.update` | News channels.update |
| `news.channels` | `delete` | `DELETE /backend/v3/api/news/channels/{channelId}` | dual-token | `news.channels.delete` | News channels.delete |
| `news.topics.management` | `list` | `GET /backend/v3/api/news/topics` | dual-token | `news.topics.management.list` | News topics.management.list |
| `news.topics` | `create` | `POST /backend/v3/api/news/topics` | dual-token | `news.topics.create` | News topics.create |
| `news.topics` | `update` | `PATCH /backend/v3/api/news/topics/{topicId}` | dual-token | `news.topics.update` | News topics.update |
| `news.topics` | `delete` | `DELETE /backend/v3/api/news/topics/{topicId}` | dual-token | `news.topics.delete` | News topics.delete |
| `news.items.versions` | `list` | `GET /backend/v3/api/news/items/{itemId}/versions` | dual-token | `news.items.versions.list` | News items.versions.list |
| `news.items.versions` | `create` | `POST /backend/v3/api/news/items/{itemId}/versions` | dual-token | `news.items.versions.create` | News items.versions.create |
| `news.items.media` | `list` | `GET /backend/v3/api/news/items/{itemId}/media` | dual-token | `news.items.media.list` | News items.media.list |
| `news.items.media` | `create` | `POST /backend/v3/api/news/items/{itemId}/media` | dual-token | `news.items.media.create` | News items.media.attach |
| `news.items.media` | `delete` | `DELETE /backend/v3/api/news/items/{itemId}/media/{mediaId}` | dual-token | `news.items.media.delete` | News items.media.delete |
| `news.moderation.cases` | `list` | `GET /backend/v3/api/news/moderation/cases` | dual-token | `news.moderation.cases.list` | News moderation.cases.list |
| `news.moderation.cases` | `retrieve` | `GET /backend/v3/api/news/moderation/cases/{caseId}` | dual-token | `news.moderation.cases.retrieve` | News moderation.cases.retrieve |
| `news.moderation.cases` | `update` | `PATCH /backend/v3/api/news/moderation/cases/{caseId}` | dual-token | `news.moderation.cases.update` | News moderation.cases.update |
| `news.comments.moderation` | `list` | `GET /backend/v3/api/news/comments/moderation` | dual-token | `news.comments.moderation.list` | News comments.moderation.list |
| `news.comments.moderation` | `update` | `PATCH /backend/v3/api/news/comments/{commentId}/moderation` | dual-token | `news.comments.moderation.update` | News comments.moderation.update |
| `news.reports.management` | `list` | `GET /backend/v3/api/news/reports` | dual-token | `news.reports.management.list` | News reports.management.list |
| `news.reports` | `update` | `PATCH /backend/v3/api/news/reports/{reportId}` | dual-token | `news.reports.update` | News reports.update |
| `news.trending.metrics` | `list` | `GET /backend/v3/api/news/trending/metrics` | dual-token | `news.trending.metrics.list` | News trending.metrics.list |
| `news.trending.metrics` | `update` | `PUT /backend/v3/api/news/trending/metrics` | dual-token | `news.trending.metrics.update` | News trending.metrics.upsert |
| `news.items.metrics` | `list` | `GET /backend/v3/api/news/items/metrics` | dual-token | `news.items.metrics.list` | News items.metrics.list |
| `news.items.metrics` | `retrieve` | `GET /backend/v3/api/news/items/{itemId}/metrics` | dual-token | `news.items.metrics.retrieve` | News items.metrics.retrieve |
| `news.items.metrics` | `rebuild` | `POST /backend/v3/api/news/items/metrics/rebuild` | dual-token | `news.items.metrics.rebuild` | News items.metrics.rebuild |
| `news.feed.candidates` | `list` | `GET /backend/v3/api/news/feed/candidates` | dual-token | `news.feed.candidates.list` | News feed.candidates.list |
| `news.feed.candidates` | `update` | `PUT /backend/v3/api/news/feed/candidates` | dual-token | `news.feed.candidates.update` | News feed.candidates.upsert |
| `news.feed.candidates` | `delete` | `DELETE /backend/v3/api/news/feed/candidates/{candidateId}` | dual-token | `news.feed.candidates.delete` | News feed.candidates.delete |
| `news.interests.management` | `list` | `GET /backend/v3/api/news/interests` | dual-token | `news.interests.management.list` | News interests.management.list |
| `news.interests` | `rebuild` | `POST /backend/v3/api/news/interests/rebuild` | dual-token | `news.interests.rebuild` | News interests.rebuild |
| `news.interests` | `delete` | `DELETE /backend/v3/api/news/interests/{interestId}` | dual-token | `news.interests.delete` | News interests.delete |
| `news.search.suggestions.management` | `list` | `GET /backend/v3/api/news/search/suggestions` | dual-token | `news.search.suggestions.management.list` | News search.suggestions.management.list |
| `news.search.suggestions` | `update` | `PUT /backend/v3/api/news/search/suggestions` | dual-token | `news.search.suggestions.update` | News search.suggestions.upsert |
| `news.search.suggestions` | `delete` | `DELETE /backend/v3/api/news/search/suggestions/{suggestionId}` | dual-token | `news.search.suggestions.delete` | News search.suggestions.delete |
| `news.search.events` | `list` | `GET /backend/v3/api/news/search/events` | dual-token | `news.search.events.list` | News search.events.list |
| `news.search.projections` | `rebuild` | `POST /backend/v3/api/news/search/projections/rebuild` | dual-token | `news.search.projections.rebuild` | News search.projections.rebuild |
| `news.experiments.management` | `list` | `GET /backend/v3/api/news/experiments` | dual-token | `news.experiments.management.list` | News experiments.management.list |
| `news.experiments` | `create` | `POST /backend/v3/api/news/experiments` | dual-token | `news.experiments.create` | News experiments.create |
| `news.experiments` | `update` | `PATCH /backend/v3/api/news/experiments/{experimentId}` | dual-token | `news.experiments.update` | News experiments.update |
| `news.experiments` | `archive` | `POST /backend/v3/api/news/experiments/{experimentId}/archive` | dual-token | `news.experiments.archive` | News experiments.archive |
| `news.notification.subscriptions.management` | `list` | `GET /backend/v3/api/news/notification/subscriptions` | dual-token | `news.notification.subscriptions.management.list` | News notification.subscriptions.management.list |
| `news.notification.subscriptions` | `delete` | `DELETE /backend/v3/api/news/notification/subscriptions/{subscriptionId}` | dual-token | `news.notification.subscriptions.delete` | News notification.subscriptions.delete |
| `news.alerts.breaking.management` | `list` | `GET /backend/v3/api/news/alerts/breaking` | dual-token | `news.alerts.breaking.management.list` | News alerts.breaking.management.list |
| `news.alerts.breaking` | `create` | `POST /backend/v3/api/news/alerts/breaking` | dual-token | `news.alerts.breaking.create` | News alerts.breaking.create |
| `news.alerts.breaking` | `update` | `PATCH /backend/v3/api/news/alerts/breaking/{alertId}` | dual-token | `news.alerts.breaking.update` | News alerts.breaking.update |
| `news.alerts.breaking` | `publish` | `POST /backend/v3/api/news/alerts/breaking/{alertId}/publish` | dual-token | `news.alerts.breaking.publish` | News alerts.breaking.publish |
| `news.alerts.breaking` | `cancel` | `POST /backend/v3/api/news/alerts/breaking/{alertId}/cancel` | dual-token | `news.alerts.breaking.cancel` | News alerts.breaking.cancel |
| `news.digests.management` | `list` | `GET /backend/v3/api/news/digests` | dual-token | `news.digests.management.list` | News digests.management.list |
| `news.digests` | `create` | `POST /backend/v3/api/news/digests` | dual-token | `news.digests.create` | News digests.create |
| `news.digests` | `publish` | `POST /backend/v3/api/news/digests/{digestId}/publish` | dual-token | `news.digests.publish` | News digests.publish |
| `news.digests.items` | `create` | `POST /backend/v3/api/news/digests/{digestId}/items` | dual-token | `news.digests.items.create` | News digests.items.attach |
| `news.trust.sources.management` | `list` | `GET /backend/v3/api/news/trust/sources` | dual-token | `news.trust.sources.management.list` | News trust.sources.management.list |
| `news.trust.sources` | `update` | `PUT /backend/v3/api/news/trust/sources` | dual-token | `news.trust.sources.update` | News trust.sources.upsert |
| `news.trust.items` | `retrieve` | `GET /backend/v3/api/news/trust/items/{itemId}` | dual-token | `news.trust.items.retrieve` | News trust.items.retrieve |
| `news.trust.items` | `update` | `PUT /backend/v3/api/news/trust/items/{itemId}` | dual-token | `news.trust.items.update` | News trust.items.upsert |
| `news.factChecks.management` | `list` | `GET /backend/v3/api/news/fact_checks` | dual-token | `news.factChecks.management.list` | News factChecks.management.list |
| `news.factChecks` | `create` | `POST /backend/v3/api/news/fact_checks` | dual-token | `news.factChecks.create` | News factChecks.create |
| `news.factChecks` | `publish` | `POST /backend/v3/api/news/fact_checks/{factCheckId}/publish` | dual-token | `news.factChecks.publish` | News factChecks.publish |
| `news.factChecks` | `archive` | `POST /backend/v3/api/news/fact_checks/{factCheckId}/archive` | dual-token | `news.factChecks.archive` | News factChecks.archive |
| `news.corrections.management` | `list` | `GET /backend/v3/api/news/corrections` | dual-token | `news.corrections.management.list` | News corrections.management.list |
| `news.corrections` | `create` | `POST /backend/v3/api/news/corrections` | dual-token | `news.corrections.create` | News corrections.create |
| `news.corrections` | `publish` | `POST /backend/v3/api/news/corrections/{correctionId}/publish` | dual-token | `news.corrections.publish` | News corrections.publish |
| `news.corrections` | `archive` | `POST /backend/v3/api/news/corrections/{correctionId}/archive` | dual-token | `news.corrections.archive` | News corrections.archive |
| `news.live.events.management` | `list` | `GET /backend/v3/api/news/live/events` | dual-token | `news.live.events.management.list` | News live.events.management.list |
| `news.live.events` | `create` | `POST /backend/v3/api/news/live/events` | dual-token | `news.live.events.create` | News live.events.create |
| `news.live.events` | `update` | `PATCH /backend/v3/api/news/live/events/{eventId}` | dual-token | `news.live.events.update` | News live.events.update |
| `news.live.events` | `publish` | `POST /backend/v3/api/news/live/events/{eventId}/publish` | dual-token | `news.live.events.publish` | News live.events.publish |
| `news.live.events` | `close` | `POST /backend/v3/api/news/live/events/{eventId}/close` | dual-token | `news.live.events.close` | News live.events.close |
| `news.live.updates` | `create` | `POST /backend/v3/api/news/live/events/{eventId}/updates` | dual-token | `news.live.updates.create` | News live.updates.create |
| `news.live.updates` | `update` | `PATCH /backend/v3/api/news/live/events/{eventId}/updates/{updateId}` | dual-token | `news.live.updates.update` | News live.updates.update |
| `news.live.updates` | `publish` | `POST /backend/v3/api/news/live/events/{eventId}/updates/{updateId}/publish` | dual-token | `news.live.updates.publish` | News live.updates.publish |
| `news.live.items` | `create` | `POST /backend/v3/api/news/live/events/{eventId}/items` | dual-token | `news.live.items.create` | News live.items.attach |

### Language Packages

| Language | Package | Install | Workspace | Status |
| --- | --- | --- | --- | --- |
| TypeScript | `@sdkwork/news-backend-sdk` | `npm install @sdkwork/news-backend-sdk` | `sdkwork-news-backend-sdk-typescript` | materialized |

### Dependency SDKs

No dependency SDKs declared (`sdkDependencies: []`).

### Agent And Machine Entrypoints

- [AGENTS.md](AGENTS.md) — agent integration guide
- [sdk-capabilities.json](sdk-capabilities.json) — machine-readable capability index
- [news-backend-sdk-integration/SKILL.md](skills/news-backend-sdk-integration/SKILL.md) — integration skill (declared in [skills/README.md](skills/README.md))
- Generated language READMEs: `sdkwork-news-backend-sdk-typescript/generated/server-openapi/README.md`

### Regenerate And Verify

Run from the repository root:

```bash
node sdks/sdkwork-news-backend-sdk/bin/generate-sdk.mjs
node ../sdkwork-specs/tools/sync-sdk-docs.mjs --repo .
node ../sdkwork-specs/tools/check-sdk-docs-standard.mjs --repo .
```

### License

`AGPL-3.0-or-later` — see repository [LICENSE](../../LICENSE).
<!-- sdkwork:sdk-docs:end -->
