# Request Contract

Owner: `sdkwork-news` (primary domain). Optional persistence composes the owning
`sdkwork-knowledgebase` capabilities; this skill maps both contracts itself and does not fork the
knowledge-base skill package (`SKILL_CAPABILITY_PROTOCOL_SPEC.md` section 1).

Authority: `@sdkwork/news-app-sdk` generated from `apis/app-api/content/news-app-api.openapi.json`;
`@sdkwork/knowledgebase-app-sdk` for the persistence branch only.

## Scripts

| Script | Outcome |
| --- | --- |
| `scripts/check.mjs` | Preflight the `content-operator` skill user for news access and optional knowledge-base access |
| `scripts/discover.mjs` | Search, list, read, and browse news content and news context |
| `scripts/personalize.mjs` | Manage favorites, follows, interests, notification subscriptions, and history |
| `scripts/engage.mjs` | Manage comments, reactions, reports, feedback, and recommendation events |
| `scripts/collect.mjs` | Collect news and optionally persist every selected article to the knowledge base |
| `scripts/resume.mjs` | Resume one still-running knowledge-base ingestion by id |
| `scripts/ingest.mjs` | Create newsroom drafts from externally collected news items |
| `scripts/editorial-item.mjs` | News item editorial lifecycle, readiness, versions, media, and metrics |
| `scripts/editorial-taxonomy.mjs` | Categories, sources, authors, channels, and topics |
| `scripts/editorial-trust.mjs` | Moderation, reports, source/item trust, fact checks, and corrections |
| `scripts/editorial-distribution.mjs` | Breaking alerts, digests, live events/updates/items |
| `scripts/editorial-operations.mjs` | Feed candidates, interests, search suggestions/events/projections, experiments, trending metrics, notification subscriptions |

All scripts read one JSON object on standard input, write one capability protocol response on standard
output, and exit `0` whenever they wrote a valid envelope. Unknown fields are rejected.

## News Operations

All targets below use `sdk: "@sdkwork/news-app-sdk"` and `surface: "app"`.

### check.mjs

| Field | Required | Mapping |
| --- | --- | --- |
| `includeEditorial` | no (default false) | When true calls backend `items.management.list` on `surface: "backend"` and returns editorial readiness |
| `includeKnowledgeBase` | no (default false) | When true follows all `spaces.list` pages for category `news` and returns readiness/space |
| `spaceName` | no (default `新闻`) | Name used to describe the selected existing news space |

Operation: `overview.retrieve` (read). With `includeEditorial`, also backend `items.management.list`
(read, `@sdkwork/news-backend-sdk`, `surface: "backend"`). With `includeKnowledgeBase`, also
`spaces.list` (read) and the space-selection rule below.

### discover.mjs

Common fields: `mode`, `cursor`, `pageSize` (1-200), `limit` (1-50), and per-mode fields below.
`mode` defaults to `search`. Every `*` field is required for that mode. When `limit` is supplied for
a cursor-paginated mode, the script follows `pageInfo.nextCursor` across pages until the limit is
filled or `hasMore` is false (bounded to 20 pages), then slices to `limit`.

| mode | Operation (read) | Fields / mapping |
| --- | --- | --- |
| `search` | `search.list` | `q?` -> query `q`; cursor/pageSize |
| `suggestions` | `search.suggestions.list` | `q?`, `locale?` |
| `list` | `items.list` | `categoryId?`, `q?`, `status?` |
| `trending` | `trending.list` | cursor/pageSize |
| `feed` | `feed.personalized.list` | cursor/pageSize, `traceId?` |
| `channel` | `channels.feed.list` | `channelId*` -> path; cursor/pageSize, `traceId?` |
| `topic` | `topics.items.list` | `topicId*` -> path; cursor/pageSize, `traceId?` |
| `related` | `items.related.list` | `itemId*` -> path; cursor/pageSize |
| `overview` | `overview.retrieve` | none |
| `categories` | `categories.list` | none |
| `channels` | `channels.list` | cursor/pageSize |
| `topics` | `topics.list` | cursor/pageSize |
| `digests` | `digests.list` | `digestType?`, `locale?`; cursor/pageSize |
| `alerts` | `alerts.breaking.list` | `severity?`, `targetType?`, `targetId?`; cursor/pageSize |
| `factChecks` | `factChecks.list` | `itemId?`, `verdict?`, `status?`; cursor/pageSize |
| `corrections` | `corrections.list` | `itemId?`, `correctionType?`, `status?`; cursor/pageSize |
| `liveEvents` | `live.events.list` | `eventType?`, `region?`, `locale?`, `status?`; cursor/pageSize |
| `liveEvent` | `live.events.retrieve` | `eventId*` -> path |
| `liveUpdates` | `live.updates.list` | `eventId*` -> path; cursor/pageSize |
| `trust` | `trust.item.retrieve` | `itemId*` -> path |
| `item` | `items.retrieve` | `itemId*` -> path |
| `itemBySlug` | `items.bySlug.retrieve` | `slug*` -> path |

`search` returns `{items: [{item, score, highlight}], ...}` with items normalized to the news item
shape; `list`/`trending`/`topic`/`related` normalize `NewsItem` entries; `feed`/`channel` entries keep
`channelId`, `rank`, `reason`, `traceId` and a normalized `item`; other list modes return the service
items. `limit` slices a returned `items` array locally after validation.

### personalize.mjs

| mode | action | Operation | Mapping |
| --- | --- | --- | --- |
| `favorites` | `list` | `favorites.list` | cursor/pageSize |
| `favorites` | `add` | `favorites.create` | `itemId*` -> path |
| `favorites` | `remove` | `favorites.delete` | `itemId*` -> path |
| `follows` | `list` | `follows.list` | cursor/pageSize |
| `follows` | `add` | `follows.create` | body `{targetType: source\|author\|topic\|channel, targetId}` |
| `follows` | `remove` | `follows.delete` | `followId*` -> path |
| `interests` | `list` | `interests.list` | cursor/pageSize |
| `interests` | `upsert` | `interests.update` | body `{targetType: source\|author\|topic\|channel\|tag, targetId, affinityScore, confidence, source: explicit\|behavior\|editorial\|imported}` |
| `notifications` | `list` | `notification.subscriptions.list` | query `userId?`, `targetType?`, `targetId?`, `channel?`; cursor/pageSize |
| `notifications` | `upsert` | `notification.subscriptions.update` | body `{targetType, targetId, channel: push\|email\|in_app\|sms, frequency: breaking\|daily\|weekly\|silent, quietStart?, quietEnd?, locale?}` |
| `notifications` | `delete` | `notification.subscriptions.delete` | `subscriptionId*` -> path |
| `history` | `list` | `history.list` | cursor/pageSize |

`mode` defaults to `favorites`, `action` defaults to `list`. List operations validate the returned
`items` array.

### engage.mjs

| mode | Operation | Mapping |
| --- | --- | --- |
| `comments` + action `list` | `comments.list` | `itemId*` -> path; cursor/pageSize |
| `comments` + action `create` | `comments.create` | `itemId*` -> path; body `{body*, parentId?}` |
| `reaction` | `reactions.update` | `itemId*` -> path; body `{reactionType: like\|dislike\|laugh\|sad\|angry\|wow}` |
| `report` | `reports.create` | body `{targetType: item\|comment\|media\|source, targetId, reason}` |
| `feedback` | `feedback.create` | body `{targetType: item\|source\|author\|topic\|channel, targetId, feedbackType: not_interested\|block_source\|less_like_this\|more_like_this\|quality, reason?}` |
| `event` | `events.create` | body `{itemId, eventType: impression\|click\|dwell\|complete\|dismiss\|share, occurredAt*, channelId?, dwellMs?, traceId?}` |

`mode` defaults to `comments`; `action` defaults to `list` for comments and `create` otherwise.
`occurredAt` must be an ISO date-time string; `dwellMs` is a non-negative integer. `comments.create`,
`reactions.update`, `reports.create`, and `feedback.create` require `confirm: true` after explicit user
confirmation; `events.create` is a tracking event and does not require confirmation.

### collect.mjs

| Field | Required | Mapping |
| --- | --- | --- |
| `source` | no | `news` or `external`; default `external` when `items` is present, otherwise `news` |
| `query` | no | News source search query -> `search.list` query `q` |
| `queries` | no | 1-10 search queries (news source only) -> one `search.list` per query, unioned/deduplicated |
| `categoryId` | no | News source filter -> `items.list` query `categoryId` |
| `status` | no | News source filter -> `items.list` query `status` |
| `items` | for external | Array of `{title*, markdown?\|body?\|summary*, sourceUrl?, publishedAt?, idempotencyKey?, visibility?}` |
| `limit` | no (default 10, 1-200) | Maximum selected articles after date filtering and deduplication; news reads follow cursors until the limit |
| `hydrate` | no (default false) | For news items without `body`, calls `items.retrieve` per item |
| `persist` | no (default `none`) | `none` or `knowledge-base` |
| `dedupe` | no (default true) | Collapse articles sharing an idempotency key; `false` rejects duplicates when persisting |
| `publishedAfter` | no | ISO date-time; keep items with `publishedAt` at or after it |
| `publishedBefore` | no | ISO date-time; keep items with `publishedAt` at or before it |
| `spaceName` | no | Knowledge-space name; default `新闻` |
| `description` | no | Passed to `spaces.create` body only when creating |
| `scope` | no | `personal`, `team`, `public`, or `enterprise`; passed to `spaces.create` only |
| `visibility` | no | `private`, `space`, `organization`, or `public`; applied by `documents.update` |
| `poll` | no | `{timeoutSeconds: 1-600 (default 120), intervalSeconds: 0.5-15 (default 2)}` |

News source reads: `search.list` when `query`/`queries` are present, otherwise `items.list`, following
cursors up to `limit`; hydration uses `items.retrieve`. External items use the
`markdown`/`body`/`summary` content (a missing Markdown heading is added), validating `sourceUrl` as
`http`/`https` and `publishedAt` as an ISO date-time when present. Articles without a parseable
`publishedAt` are excluded when a date filter is set;
`duplicatesSkipped` and `filteredOut` report the counts. The idempotency key is always derived for
selected articles and used as `body.idempotencyKey` when persisting.

### resume.mjs

Fields: `ingestId*`, `spaceId*`, `title*`, `idempotencyKey?`, `visibility?`, `poll?`. Calls only
`ingests.retrieve`, then `documents.list` and optional `documents.update`; never calls `ingests.create`.

## Knowledge-Base Persistence Branch

Only when `persist` is `knowledge-base`. All targets use `sdk: "@sdkwork/knowledgebase-app-sdk"`, `surface: "app"`.

| Operation | Use | Side effect |
| --- | --- | --- |
| `spaces.list` | List accessible spaces filtered by category `news` | None |
| `spaces.create` | Create the `新闻` news space only when no accessible `news` space exists | Creates a space |
| `ingests.create` | Create one Markdown news document by ingestion | Creates a document; body `idempotencyKey` required |
| `ingests.retrieve` | Poll one ingestion job by returned id | None |
| `documents.list` | Find the document produced by a successful ingestion | None |
| `documents.update` | Apply `visibility` after successful ingestion | Updates document metadata |

### Space resolution

1. Call `spaces.list` with query `category: "news"`, `pageSize: 200`, following every cursor; ignore
   items without a non-empty string `id` and items with status `archived` or `deleted`.
2. Prefer an accessible `news` space whose name equals the requested `spaceName` (default `新闻`);
   otherwise use the newest accessible `news` space by numeric id.
3. If none exists, call `spaces.create` once with `{name: spaceName, category: "news", description?,
   scope?}` and use the returned id. On `conflict`, list once more and apply step 2; if still none,
   return `conflict` / `news.space_create_race`.
4. Never create a space when step 2 resolved one; never invent a space id.

### Idempotency and ingestion

The ingestion key is a body field of `ingests.create` (not the protocol top-level field). When
`idempotencyKey` is absent, the script derives `news-<32 hex>` for the collected article as the first
32 hex characters of SHA-256 over the normalized `sourceUrl`, or over `title` + newline + `publishedAt`
when no URL exists. A duplicate derived key inside one persisted batch is rejected with
`news.duplicate_idempotency_key`. Reuse the returned key only to retry the same logical article.

`ingests.create` is called once per article. The script polls `ingests.retrieve` until the job is
`succeeded`, `failed`, or `cancelled`, or the wait budget expires; on success it finds the document
through `documents.list` (exact title match, highest numeric id) and applies optional
`documents.update`. A still-running job returns `unavailable` / `news.ingest_still_running`,
`retryable: true`, with `details.ingestId`, `details.spaceId`, `details.title`, and
`details.idempotencyKey`; resume with `resume.mjs` instead of creating another ingestion.


## Editorial Backend Operations

Editorial scripts target `sdk: "@sdkwork/news-backend-sdk"` with `surface: "backend"`. All are
backend-admin capabilities and require exact per-operation skill-user grants; `list` and `retrieve`
are reads, every other operation is a side effect. Every editorial date-time input (`scheduledFor`,
`scheduledAt`, `expiresAt`, `reviewedAt`, `computedAt`, `generatedAt`, `startedAt`, `publishedAt`) must
include an explicit timezone (`Z` or `+HH:MM`). `confirm: true` is required for the high-risk
actions named below after explicit user confirmation.

### ingest.mjs

Input fields: `items*` (non-empty array, at most 200), `defaultCategoryId`, `defaultAuthorName`,
`defaultTags`, `dedupe` (default true), `checkDuplicates` (default true; calls `items.management.list`
by title and skips an existing title as `status: "duplicate"`; when the input has `publishedAt`, an
existing item with a different `publishedAt` is treated as a new article). Each item accepts `title*`, `slug?`, `summary?`,
`body?|markdown?|summary?`, `authorName?`, `priority?`, `tags?`, `categoryId?`, `sourceUrl?`,
`publishedAt?`. The script validates items, deduplicates by source URL or title+publishedAt, and
creates **drafts only** through `items.create` on `@sdkwork/news-backend-sdk` with
`surface: "backend"`. `sourceUrl` is appended to the body as `Source: <url>` and `publishedAt` as
`Published: <iso>`. It never publishes or schedules; review the drafts and use `editorial-item.mjs`
with `confirm: true` for those transitions. Output: `{skillUser, operationId: "items.create",
created, failed, duplicatesSkipped, skippedExisting, results[]}`. A session-level failure stops the
batch and returns partial results in `error.details`. `checkDuplicates: true` (default) calls
`items.management.list` with `q: title` and skips an existing title as `status: "duplicate"`; set
`checkDuplicates: false` only when the profile cannot read the management list or duplicates are
intentional.

### editorial-item.mjs

Input fields: `action`, `itemId`, `item`, `scheduledFor`, `media`, `mediaId`, `categoryId`, `q`,
`status`, `cursor`, `pageSize`, `body`, `confirm`, `overrideReadiness`.

| action | Operation | Input mapping |
| --- | --- | --- |
| `list` | `items.management.list` | query `categoryId?`, `q?`, `status?` |
| `create` | `items.create` | body from `item` (title required) |
| `update` | `items.update` | path `itemId`; body from `item` (at least one field) |
| `delete` | `items.delete` | path `itemId`; confirm |
| `publish` | `items.publish` | path `itemId`; confirm; readiness `canPublish` |
| `schedule` | `items.schedule` | path `itemId`; body `{scheduledFor}` future ISO with timezone (`Z` or `+HH:MM`); confirm; readiness `canSchedule` |
| `archive` | `items.archive` | path `itemId`; confirm; readiness `canArchive` |
| `feature` | `items.feature` | path `itemId`; confirm; readiness `canFeature` |
| `readiness` | `items.editorialReadiness.retrieve` | path `itemId` |
| `versions-list` | `items.versions.list` | path `itemId` |
| `version-create` | `items.versions.create` | path `itemId`; body from `item` |
| `media-list` | `items.media.list` | path `itemId` |
| `media-attach` | `items.media.create` | path `itemId`; body from `media` |
| `media-delete` | `items.media.delete` | path `itemId`, `mediaId`; confirm |
| `metrics-list` | `items.metrics.list` | query `cursor?`, `pageSize?` |
| `metrics-retrieve` | `items.metrics.retrieve` | path `itemId` |
| `metrics-rebuild` | `items.metrics.rebuild` | body object (empty object when omitted) |

`item` accepts only `categoryId`, `slug`, `title`, `summary`, `body`, `authorName`, `priority`,
`tags`, and `sourceUrl`. `sourceUrl` is validated as http/https and appended to `body` as
`Source: <url>` when not already present. On create, when `summary` is absent but `body` is present,
the summary is derived from the body (first 280 characters). `media` accepts only `id`, `kind`, `source`, `uri`, `url`,
`publicUrl`, `mimeType`, `sizeBytes`, `width`, `height`, `durationSeconds`, `altText`, `title`,
`metadata`; `kind` is one of image/video/audio/voice/document/archive/other, `source` is one of
drive/external_url/provider_asset/generated, `external_url` requires `url` or `publicUrl`, and
`image` media requires a non-empty `altText`.

### editorial-taxonomy.mjs

Input fields: `resource` (`categories`, `sources`, `authors`, `channels`, `topics`), `action`
(`list`, `create`, `update`, `delete`), `id`, `body`, `cursor`, `pageSize`, `confirm`.
Operations: `<resource>.management.list` (categories uses `categories.management.list` with no
query), `<resource>.create`, `<resource>.update`, `<resource>.delete`. Update/delete map `id` to
`categoryId`/`sourceId`/`authorId`/`channelId`/`topicId`; delete requires confirm. Body fields:
categories `slug`, `title`, `description`, `priority`, `enabled`; sources `slug`, `title`,
`sourceType`, `trustTier`, `status`, `locale`, `region`, `homepageUrl`; authors `slug`, `displayName`,
`bio`, `status`, `sourceId`, `userId`; channels `slug`, `title`, `description`, `type`
(`editorial`/`algorithmic`/`topic`/`following`/`hot`), `status` (`active`/`inactive`/`archived`),
`priority`; topics `slug`, `title`, `description`, `status`, `priority`. Create requires
`title` (or `displayName` for authors).

### editorial-trust.mjs

Input fields: `resource`, `action`, `id`, `itemId`, `sourceId`, `credibilityStatus`, `trustTier`,
`verdict`, `status`, `correctionType`, `body`, `confirm`, `cursor`, `pageSize`.

| resource / action | Operation | Mapping |
| --- | --- | --- |
| `moderationCases` / `list` | `moderation.cases.list` | query cursor/pageSize |
| `moderationCases` / `retrieve` | `moderation.cases.retrieve` | `id` -> path caseId |
| `moderationCases` / `update` | `moderation.cases.update` | `id` -> path caseId; body object; confirm |
| `commentModeration` / `list` | `comments.moderation.list` | query cursor/pageSize |
| `commentModeration` / `update` | `comments.moderation.update` | `id` -> path commentId; body object; confirm |
| `reports` / `list` | `reports.management.list` | query cursor/pageSize |
| `reports` / `update` | `reports.update` | `id` -> path reportId; body object; confirm |
| `sourceTrust` / `list` | `trust.sources.management.list` | query sourceId, credibilityStatus, trustTier, cursor, pageSize |
| `sourceTrust` / `upsert` | `trust.sources.update` | validated body; confirm |
| `itemTrust` / `retrieve` | `trust.items.retrieve` | path itemId |
| `itemTrust` / `upsert` | `trust.items.update` | path itemId; validated body; confirm |
| `factChecks` / `list` | `factChecks.management.list` | query itemId, verdict, status, cursor, pageSize |
| `factChecks` / `create` | `factChecks.create` | body `{claim*, verdict*, summary*, itemId?, evidenceUrl?, reviewerUserId?}`; confirm |
| `factChecks` / `publish` | `factChecks.publish` | `id` -> path factCheckId; confirm |
| `factChecks` / `archive` | `factChecks.archive` | `id` -> path factCheckId; confirm |
| `corrections` / `list` | `corrections.management.list` | query itemId, correctionType, status, cursor, pageSize |
| `corrections` / `create` | `corrections.create` | body `{itemId*, correctionType*, title*, body*, actorUserId?}`; confirm |
| `corrections` / `publish` | `corrections.publish` | `id` -> path correctionId; confirm |
| `corrections` / `archive` | `corrections.archive` | `id` -> path correctionId; confirm |

`sourceTrust` body requires sourceId, trustScore (0-100), trustTier, credibilityStatus,
correctionCount (>=0), reviewedAt (ISO date-time). `itemTrust` body requires trustScore (0-100),
correctionCount (>=0), riskLevel (low/medium/high/unknown), computedAt (ISO date-time).

### editorial-distribution.mjs

Input fields: `resource`, `action`, `id`, `eventId`, `updateId`, `itemId`, `severity`, `targetType`,
`targetId`, `digestType`, `locale`, `eventType`, `region`, `status`, `cursor`, `pageSize`, `body`,
`confirm`.

| resource | actions -> operations |
| --- | --- |
| `alerts` | `list` -> `alerts.breaking.management.list`; `create` -> `alerts.breaking.create`; `update` -> `alerts.breaking.update`; `publish` -> `alerts.breaking.publish` (confirm); `cancel` -> `alerts.breaking.cancel` (confirm) |
| `digests` | `list` -> `digests.management.list`; `create` -> `digests.create`; `publish` -> `digests.publish` (confirm); `attach-item` -> `digests.items.create` |
| `liveEvents` | `list` -> `live.events.management.list`; `create` -> `live.events.create`; `update` -> `live.events.update`; `publish` -> `live.events.publish` (confirm); `close` -> `live.events.close` (confirm) |
| `liveUpdates` | `create` -> `live.updates.create` (eventId); `update` -> `live.updates.update` (eventId, updateId); `publish` -> `live.updates.publish` (eventId, updateId; confirm) |
| `liveItems` | `attach` -> `live.items.create` (eventId) |

Bodies are validated from the generated commands: alert `{title, summary, severity, audienceType,
priority, itemId?, targetType?, targetId?, scheduledAt?, expiresAt?}` with targeted alerts requiring
targetType/targetId; digest `{digestKey, title, digestType, summary?, audienceType?, locale?,
publishedAt?}`; digest item `{itemId, rank, section?, reason?}`; live event `{slug, title, summary,
eventType, priority, region?, locale?, startedAt?}`; live update `{body, updateType, importance,
title?, sourceId?, authorId?, itemId?}`; live item `{itemId, relationType, rank, note?}`.

### editorial-operations.mjs

Input fields: `resource`, `action`, `id`, `userId`, `streamKey`, `q`, `locale`, `targetType`,
`targetId`, `channel`, `cursor`, `pageSize`, `body`, `confirm`.

| resource | actions -> operations |
| --- | --- |
| `feedCandidates` | `list` -> `feed.candidates.list`; `upsert` -> `feed.candidates.update`; `delete` -> `feed.candidates.delete` (confirm) |
| `interests` | `list` -> `interests.management.list`; `rebuild` -> `interests.rebuild` (confirm); `delete` -> `interests.delete` (confirm) |
| `searchSuggestions` | `list` -> `search.suggestions.management.list`; `upsert` -> `search.suggestions.update`; `delete` -> `search.suggestions.delete` (confirm) |
| `searchEvents` | `list` -> `search.events.list` |
| `searchProjections` | `rebuild` -> `search.projections.rebuild` (confirm) |
| `experiments` | `list` -> `experiments.management.list`; `create` -> `experiments.create`; `update` -> `experiments.update`; `archive` -> `experiments.archive` (confirm) |
| `trendingMetrics` | `list` -> `trending.metrics.list`; `upsert` -> `trending.metrics.update` |
| `notificationSubscriptions` | `list` -> `notification.subscriptions.management.list`; `delete` -> `notification.subscriptions.delete` (confirm) |

Feed candidate body requires streamKey, itemId, score, reasonCode, generatedAt (ISO); search
suggestion body requires normalizedQuery, displayQuery, suggestionType, rank, score, computedAt (ISO).

### Editorial Output

Each editorial script returns `ok` with `{skillUser, resource? or action, operationId, data}` where
`data` is the generated SDK result. Readiness-blocked transitions return `conflict` /
`news.editorial_not_ready` with the readiness payload. Missing confirmation returns `invalid-input` /
`news.confirmation_required`. A backend target rejected by the host is returned as `invalid-input`;
the skill reports the host gap and does not fall back. The generated backend contracts do not declare
a client idempotency key for editorial writes, so no top-level `idempotencyKey` is sent; before
retrying a create/publish/schedule/delete, re-read the target state to avoid a duplicate action.

## Outputs

- `check.mjs`: `{skillUser, news: {ready: true}, editorial?: {ready: true}, knowledgeBase?: {ready, spacesFound, newsSpace}}`.
- `discover.mjs`: `{skillUser, mode, operationId, data}`.
- `personalize.mjs`: `{skillUser, mode, action, operationId, data}`.
- `engage.mjs`: `{skillUser, mode, action, operationId, data}`.
- `collect.mjs` with `persist: none`: `{skillUser, source, persist, operationId?, items: [...],
  duplicatesSkipped, filteredOut}` and no knowledge-base calls; each item carries `idempotencyKey`.
- `collect.mjs` with `persist: knowledge-base`: the above plus `space {spaceId, spaceName, category,
  resolvedBy, created}`, `saved`, `failed`, and `results[]` with `{index, title, status, ingestId?,
  document?, idempotencyKey?, outcome?, error?}`.
- `resume.mjs`: the ingestion result `{ingestId, spaceId, title, state: succeeded, idempotencyKey?,
  document {id, spaceId, title, visibility?, contentState?, indexState?}}`.

## Failure Outcomes

Statuses pass through unchanged. `auth-required` and `context-required` carry
`details.skillUser: "content-operator"` and `details.setupGuide: "references/user-configuration.md"`;
the skill shows that guide and stops dependent work. `permission-denied` carries `details.capability`
when the profile lacks an exact operation. `invalid-input` must be corrected, not retried unchanged.
`unavailable` preserves `retryable`; only a retryable failure with the original idempotency identity
may repeat a write. A session-level outcome (`auth-required`, `context-required`, `permission-denied`,
`grant-invalid`, `insufficient-balance`, `quota-exceeded`) stops the batch and returns partial
`results` and the saved count in `error.details`.

## Declared Skill-User Capabilities

```text
@sdkwork/news-app-sdk#overview.retrieve
@sdkwork/news-app-sdk#categories.list
@sdkwork/news-app-sdk#items.list
@sdkwork/news-app-sdk#items.retrieve
@sdkwork/news-app-sdk#items.bySlug.retrieve
@sdkwork/news-app-sdk#channels.list
@sdkwork/news-app-sdk#channels.feed.list
@sdkwork/news-app-sdk#topics.list
@sdkwork/news-app-sdk#topics.items.list
@sdkwork/news-app-sdk#feed.personalized.list
@sdkwork/news-app-sdk#items.related.list
@sdkwork/news-app-sdk#trending.list
@sdkwork/news-app-sdk#search.list
@sdkwork/news-app-sdk#search.suggestions.list
@sdkwork/news-app-sdk#alerts.breaking.list
@sdkwork/news-app-sdk#digests.list
@sdkwork/news-app-sdk#trust.item.retrieve
@sdkwork/news-app-sdk#factChecks.list
@sdkwork/news-app-sdk#corrections.list
@sdkwork/news-app-sdk#live.events.list
@sdkwork/news-app-sdk#live.events.retrieve
@sdkwork/news-app-sdk#live.updates.list
@sdkwork/news-app-sdk#favorites.list
@sdkwork/news-app-sdk#favorites.create
@sdkwork/news-app-sdk#favorites.delete
@sdkwork/news-app-sdk#follows.list
@sdkwork/news-app-sdk#follows.create
@sdkwork/news-app-sdk#follows.delete
@sdkwork/news-app-sdk#interests.list
@sdkwork/news-app-sdk#interests.update
@sdkwork/news-app-sdk#notification.subscriptions.list
@sdkwork/news-app-sdk#notification.subscriptions.update
@sdkwork/news-app-sdk#notification.subscriptions.delete
@sdkwork/news-app-sdk#history.list
@sdkwork/news-app-sdk#comments.list
@sdkwork/news-app-sdk#comments.create
@sdkwork/news-app-sdk#reactions.update
@sdkwork/news-app-sdk#reports.create
@sdkwork/news-app-sdk#feedback.create
@sdkwork/news-app-sdk#events.create
@sdkwork/knowledgebase-app-sdk#spaces.list
@sdkwork/knowledgebase-app-sdk#spaces.create
@sdkwork/knowledgebase-app-sdk#ingests.create
@sdkwork/knowledgebase-app-sdk#ingests.retrieve
@sdkwork/knowledgebase-app-sdk#documents.list
@sdkwork/knowledgebase-app-sdk#documents.update
@sdkwork/news-backend-sdk#alerts.breaking.cancel
@sdkwork/news-backend-sdk#alerts.breaking.create
@sdkwork/news-backend-sdk#alerts.breaking.management.list
@sdkwork/news-backend-sdk#alerts.breaking.publish
@sdkwork/news-backend-sdk#alerts.breaking.update
@sdkwork/news-backend-sdk#authors.create
@sdkwork/news-backend-sdk#authors.delete
@sdkwork/news-backend-sdk#authors.management.list
@sdkwork/news-backend-sdk#authors.update
@sdkwork/news-backend-sdk#categories.create
@sdkwork/news-backend-sdk#categories.delete
@sdkwork/news-backend-sdk#categories.management.list
@sdkwork/news-backend-sdk#categories.update
@sdkwork/news-backend-sdk#channels.create
@sdkwork/news-backend-sdk#channels.delete
@sdkwork/news-backend-sdk#channels.management.list
@sdkwork/news-backend-sdk#channels.update
@sdkwork/news-backend-sdk#comments.moderation.list
@sdkwork/news-backend-sdk#comments.moderation.update
@sdkwork/news-backend-sdk#corrections.archive
@sdkwork/news-backend-sdk#corrections.create
@sdkwork/news-backend-sdk#corrections.management.list
@sdkwork/news-backend-sdk#corrections.publish
@sdkwork/news-backend-sdk#digests.create
@sdkwork/news-backend-sdk#digests.items.create
@sdkwork/news-backend-sdk#digests.management.list
@sdkwork/news-backend-sdk#digests.publish
@sdkwork/news-backend-sdk#experiments.archive
@sdkwork/news-backend-sdk#experiments.create
@sdkwork/news-backend-sdk#experiments.management.list
@sdkwork/news-backend-sdk#experiments.update
@sdkwork/news-backend-sdk#factChecks.archive
@sdkwork/news-backend-sdk#factChecks.create
@sdkwork/news-backend-sdk#factChecks.management.list
@sdkwork/news-backend-sdk#factChecks.publish
@sdkwork/news-backend-sdk#feed.candidates.delete
@sdkwork/news-backend-sdk#feed.candidates.list
@sdkwork/news-backend-sdk#feed.candidates.update
@sdkwork/news-backend-sdk#interests.delete
@sdkwork/news-backend-sdk#interests.management.list
@sdkwork/news-backend-sdk#interests.rebuild
@sdkwork/news-backend-sdk#items.archive
@sdkwork/news-backend-sdk#items.create
@sdkwork/news-backend-sdk#items.delete
@sdkwork/news-backend-sdk#items.editorialReadiness.retrieve
@sdkwork/news-backend-sdk#items.feature
@sdkwork/news-backend-sdk#items.management.list
@sdkwork/news-backend-sdk#items.media.create
@sdkwork/news-backend-sdk#items.media.delete
@sdkwork/news-backend-sdk#items.media.list
@sdkwork/news-backend-sdk#items.metrics.list
@sdkwork/news-backend-sdk#items.metrics.rebuild
@sdkwork/news-backend-sdk#items.metrics.retrieve
@sdkwork/news-backend-sdk#items.publish
@sdkwork/news-backend-sdk#items.schedule
@sdkwork/news-backend-sdk#items.update
@sdkwork/news-backend-sdk#items.versions.create
@sdkwork/news-backend-sdk#items.versions.list
@sdkwork/news-backend-sdk#live.events.close
@sdkwork/news-backend-sdk#live.events.create
@sdkwork/news-backend-sdk#live.events.management.list
@sdkwork/news-backend-sdk#live.events.publish
@sdkwork/news-backend-sdk#live.events.update
@sdkwork/news-backend-sdk#live.items.create
@sdkwork/news-backend-sdk#live.updates.create
@sdkwork/news-backend-sdk#live.updates.publish
@sdkwork/news-backend-sdk#live.updates.update
@sdkwork/news-backend-sdk#moderation.cases.list
@sdkwork/news-backend-sdk#moderation.cases.retrieve
@sdkwork/news-backend-sdk#moderation.cases.update
@sdkwork/news-backend-sdk#notification.subscriptions.delete
@sdkwork/news-backend-sdk#notification.subscriptions.management.list
@sdkwork/news-backend-sdk#reports.management.list
@sdkwork/news-backend-sdk#reports.update
@sdkwork/news-backend-sdk#search.events.list
@sdkwork/news-backend-sdk#search.projections.rebuild
@sdkwork/news-backend-sdk#search.suggestions.delete
@sdkwork/news-backend-sdk#search.suggestions.management.list
@sdkwork/news-backend-sdk#search.suggestions.update
@sdkwork/news-backend-sdk#sources.create
@sdkwork/news-backend-sdk#sources.delete
@sdkwork/news-backend-sdk#sources.management.list
@sdkwork/news-backend-sdk#sources.update
@sdkwork/news-backend-sdk#topics.create
@sdkwork/news-backend-sdk#topics.delete
@sdkwork/news-backend-sdk#topics.management.list
@sdkwork/news-backend-sdk#topics.update
@sdkwork/news-backend-sdk#trending.metrics.list
@sdkwork/news-backend-sdk#trending.metrics.update
@sdkwork/news-backend-sdk#trust.items.retrieve
@sdkwork/news-backend-sdk#trust.items.update
@sdkwork/news-backend-sdk#trust.sources.management.list
@sdkwork/news-backend-sdk#trust.sources.update
```

The knowledge-base references are required only for `persist: knowledge-base`; the host allowlist may
omit them for a profile that never persists news. The `@sdkwork/news-backend-sdk#...` references are
required only for a profile that performs newsroom editorial operations; grant them per operation
and only to an account with current backend-admin authorization.
