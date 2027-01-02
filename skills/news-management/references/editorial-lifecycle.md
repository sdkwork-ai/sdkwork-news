# Newsroom Editorial Lifecycle

This reference covers the **editorial/operator lifecycle** of SDKWork News: how a news item is
created, prepared, scheduled, published, featured, archived, corrected, and deleted, and the
supporting taxonomy, people, moderation, trust, live, digest, alert, metrics, and growth operations.

## Boundary And Execution Path

- The **application user (reader)** lifecycle is executed through `@sdkwork/news-app-sdk` with
  `surface: "app"` by `discover.mjs`, `personalize.mjs`, `engage.mjs`, `collect.mjs`, and
  `resume.mjs`.
- The **newsroom editorial** lifecycle is executed through `@sdkwork/news-backend-sdk` with
  `surface: "backend"` by `editorial-item.mjs`, `editorial-taxonomy.mjs`, `editorial-trust.mjs`,
  `editorial-distribution.mjs`, and `editorial-operations.mjs`.
- The host must register the backend surface and grant each exact
  `@sdkwork/news-backend-sdk#<operationId>` to the resolved skill user. A valid app reader session
  alone is not sufficient; the service must confirm current backend-admin authorization on every
  call. A bridge that does not implement the backend surface rejects it as `invalid-input`; the
  skill reports the host gap and uses the newsroom admin surface when available. It never calls
  raw backend HTTP or falls back to an app endpoint.
- The current `apis/backend-api/content/news-backend-api.openapi.json` materializes **93** operations.
  The 27 operations that exist only in `apis/_registry/news-professional-api.operations.json` are
  listed at the end as blueprint-only and `MUST NOT` be called until they are materialized in the
  backend API and generated SDK.

## Item State Model

```text
draft --items.schedule--> scheduled --(time)--> published
draft --items.publish--> published
published --items.archive--> archived
scheduled --items.update--> draft                (reschedule/withdraw before publication)
any non-deleted state --items.delete--> deleted  (explicit confirm: true only)
published --items.feature--> featured flag
published --items.versions.create--> new content version
published --corrections.create/publish--> correction notice on the item
published --factChecks.create/publish--> fact-check verdict on the item
published --live.items.create--> attached to a live event
```

### Safe Editorial Flow

1. Create a draft with `editorial-item.mjs` action `create` (title, summary, body, category, author,
   priority, tags, optional `sourceUrl` attribution written into the body), or batch-create drafts
   from externally collected items with `ingest.mjs` (drafts only; never publishes).
2. Edit with action `update` or create a version with `version-create`; attach media with
   `media-attach` (valid `kind` and `source`, alt text for images).
3. For publish, schedule, archive, or feature the script first calls
   `items.editorialReadiness.retrieve`. If `ready` or the matching `can*` flag is false it returns
   `conflict` / `news.editorial_not_ready` and does not write. `overrideReadiness: true` is allowed
   only after explicit user acceptance of the reported issues.
4. High-risk actions require `confirm: true` after explicit user confirmation: `publish`, `schedule`,
   `archive`, `feature`, `delete`, `media-delete`; taxonomy `delete`; all non-read trust/moderation
   actions; alert `publish`/`cancel`; digest `publish`; live event `publish`/`close`; live update
   `publish`; operations `delete`/`rebuild`/`archive`.
5. After every action verify the returned state and identifiers; never claim a state the service did
   not return.

## Materialized Backend Operation Catalog (93)

All targets use `sdk: "@sdkwork/news-backend-sdk"`, `surface: "backend"`. `list`/`retrieve` are reads;
all other operations are side effects. Complete input/output mappings are in
`references/request-contract.md`; the full command schemas are in the generated backend SDK.

### Items, Media, Versions, Metrics (17)

| Operation | Purpose |
| --- | --- |
| `items.management.list` | List items for editorial management |
| `items.create` | Create a draft item |
| `items.update` | Edit an item |
| `items.delete` | Delete an item (confirm only) |
| `items.publish` | Publish an item |
| `items.schedule` | Schedule publication |
| `items.archive` | Archive a published item |
| `items.feature` | Feature/unfeature an item |
| `items.editorialReadiness.retrieve` | Read readiness before publish/schedule/archive/feature |
| `items.versions.list` / `items.versions.create` | Inspect or create content versions |
| `items.media.list` / `items.media.create` / `items.media.delete` | Inspect, attach, or remove media |
| `items.metrics.list` / `items.metrics.retrieve` / `items.metrics.rebuild` | Read or rebuild item metrics |

### Taxonomy And People (20)

| Resource | Operations |
| --- | --- |
| Categories | `categories.management.list`, `categories.create`, `categories.update`, `categories.delete` |
| Sources | `sources.management.list`, `sources.create`, `sources.update`, `sources.delete` |
| Authors | `authors.management.list`, `authors.create`, `authors.update`, `authors.delete` |
| Channels | `channels.management.list`, `channels.create`, `channels.update`, `channels.delete` |
| Topics | `topics.management.list`, `topics.create`, `topics.update`, `topics.delete` |

### Moderation, Reports, Trust, Fact Checks, Corrections (19)

| Resource | Operations |
| --- | --- |
| Moderation cases | `moderation.cases.list`, `moderation.cases.retrieve`, `moderation.cases.update` |
| Comment moderation | `comments.moderation.list`, `comments.moderation.update` |
| User reports | `reports.management.list`, `reports.update` |
| Source trust | `trust.sources.management.list`, `trust.sources.update` |
| Item trust | `trust.items.retrieve`, `trust.items.update` |
| Fact checks | `factChecks.management.list`, `factChecks.create`, `factChecks.publish`, `factChecks.archive` |
| Corrections | `corrections.management.list`, `corrections.create`, `corrections.publish`, `corrections.archive` |

### Distribution: Alerts, Digests, Live (18)

| Resource | Operations |
| --- | --- |
| Breaking alerts | `alerts.breaking.management.list`, `alerts.breaking.create`, `alerts.breaking.update`, `alerts.breaking.publish`, `alerts.breaking.cancel` |
| Digests | `digests.management.list`, `digests.create`, `digests.publish`, `digests.items.create` |
| Live events | `live.events.management.list`, `live.events.create`, `live.events.update`, `live.events.publish`, `live.events.close` |
| Live updates | `live.updates.create`, `live.updates.update`, `live.updates.publish` |
| Live items | `live.items.create` |

### Growth, Discovery, Subscriptions (19)

| Resource | Operations |
| --- | --- |
| Feed candidates | `feed.candidates.list`, `feed.candidates.update`, `feed.candidates.delete` |
| Interests | `interests.management.list`, `interests.rebuild`, `interests.delete` |
| Search suggestions | `search.suggestions.management.list`, `search.suggestions.update`, `search.suggestions.delete` |
| Search events/projections | `search.events.list`, `search.projections.rebuild` |
| Experiments | `experiments.management.list`, `experiments.create`, `experiments.update`, `experiments.archive` |
| Trending metrics | `trending.metrics.list`, `trending.metrics.update` |
| Notification subscriptions (admin) | `notification.subscriptions.management.list`, `notification.subscriptions.delete` |

## Blueprint-Only Operations (Not Yet Materialized)

The professional operation registry lists these 27 operations, but the current backend OpenAPI and
generated `@sdkwork/news-backend-sdk` do not materialize them. They `MUST NOT` be invoked by this
skill until generated and registered; plan them with the user and use an approved admin surface.

- Stories: `stories.management.list`, `stories.create`, `stories.retrieve`, `stories.update`,
  `stories.delete`, `stories.publish`, `stories.archive`, `stories.items.attach`, `stories.items.delete`,
  `stories.timeline.create`, `stories.timeline.update`
- Editorial assignments and review tasks: `editorial.assignments.list`, `editorial.assignments.create`,
  `editorial.assignments.update`, `editorial.reviewTasks.list`, `editorial.reviewTasks.update`
- Imports and exports: `imports.ninjs.create`, `imports.newsmlG2.create`, `imports.retrieve`,
  `exports.ninjs.create`, `exports.schemaOrg.create`
- Provenance, rights, body blocks, Schema.org, audit: `items.c2paProvenance.upsert`, `items.rights.upsert`,
  `items.bodyBlocks.create`, `items.bodyBlocks.update`, `items.schemaOrg.rebuild`, `apiOperationAudits.list`


## Current Contract Limits (Not Skill Bugs)

The materialized `NewsItemCommand` exposes `categoryId`, `slug`, `title`, `summary`, `body`,
`authorName`, `priority`, and `tags` only. It does not expose `sourceId`, `sourceUrl`, `publishedAt`,
`scheduledFor`, topic ids, or channel ids. This skill compensates by writing `sourceUrl`/`publishedAt`
into the article body as attribution lines and by using the separate schedule action. Item-level
source/topic/channel linkage, preview endpoints, draft retrieval, review-task/approval workflows, and
client idempotency keys for editorial writes are not materialized in the current backend contract.
Use the newsroom admin surface, management list, readiness, confirmations, and the creative
standards in `references/editorial-standards.md`; do not invent unsupported fields or call raw HTTP.

## Script Mapping

| Script | Resource scope |
| --- | --- |
| `editorial-item.mjs` | Items, versions, media, item metrics |
| `editorial-taxonomy.mjs` | Categories, sources, authors, channels, topics |
| `editorial-trust.mjs` | Moderation cases, comment moderation, reports, source/item trust, fact checks, corrections |
| `editorial-distribution.mjs` | Breaking alerts, digests, live events/updates/items |
| `editorial-operations.mjs` | Feed candidates, interests, search suggestions/events/projections, experiments, trending metrics, notification subscriptions |

## Editorial Standards

Follow `references/editorial-standards.md` for sourcing, verification, corrections and retractions,
privacy, copyright, embargo, sensitive content, accessibility, AI disclosure, distribution, and
audit. Never publish, schedule, archive, feature, moderate, correct, or delete without explicit user
confirmation and the returned service state.
