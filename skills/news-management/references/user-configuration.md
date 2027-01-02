# Skill User Configuration Guide (内容运营)

This skill executes for the configured **`content-operator`** skill user (内容运营, role
`content_operator`, application `sdkwork-news`). The host owns the profile, its login, and its
permission allowlist; the skill never reads credentials. When the profile is missing, unbound, not
signed in, or lacks an operation, the script returns a typed outcome with
`details.skillUser: "content-operator"` and `details.setupGuide:
"references/user-configuration.md"`; show this guide and stop dependent work.

## What is configured

| Item | Value |
| --- | --- |
| Skill-user id | `content-operator` |
| Display label | `内容运营` |
| Role label | `content_operator` (the default IAM content-operations account role of `IAM_APPLICATION_BOOTSTRAP_SPEC.md`) |
| Application | `sdkwork-news` (with optional `sdkwork-knowledgebase` persistence) |
| Bound account | `account.userId`: the decimal IAM user id of the content-operations account the user designates |
| Session mode | `reuse-host` (default) or `oauth` |
| Required capabilities | The exact `@sdkwork/news-app-sdk#...` reader operation set, the optional `@sdkwork/knowledgebase-app-sdk#...` persistence set, and — for newsroom editors only — the exact `@sdkwork/news-backend-sdk#...` editorial operation set |

The profile is host-private configuration, never part of the skill package or a repository:

- Skill-users root: `SDKWORK_SKILL_USERS_HOME` when set, otherwise `<DSH_HOME>/skill-users`
  (for the BirdCoder host this is the host's user-private `DSH_HOME`; for example `~/.birdcoder/skill-users`).
- Configuration: `<root>/config.json` (owner-only, `0700` directory / `0600` file).
- Dedicated session slot: `<root>/sessions/content-operator.json`.
- Reused host login: `<DSH_HOME>/iam/relay-session.json`, then `<DSH_HOME>/iam/session.json`.

Follow `SKILL_USER_SPEC.md` section 3 for the configuration model and
`schemas/sdkwork.skill-users.schema.v1.json` for its machine schema.

## 1. Add the profile

Collect the content-operations IAM user id (the account that should own the news work). Then run the
maintenance CLI from the SDKWork standards checkout (use the installed equivalent path when
`sdkwork-specs` is not adjacent):

```bash
node <sdkwork-specs>/tools/skill-user.mjs add-user \
  --id content-operator --label 内容运营 --role content_operator \
  --userId <iam-user-id> --mode reuse-host \
  --capability @sdkwork/news-app-sdk#overview.retrieve \
  --capability @sdkwork/news-app-sdk#categories.list \
  --capability @sdkwork/news-app-sdk#items.list \
  --capability @sdkwork/news-app-sdk#items.retrieve \
  --capability @sdkwork/news-app-sdk#items.bySlug.retrieve \
  --capability @sdkwork/news-app-sdk#channels.list \
  --capability @sdkwork/news-app-sdk#channels.feed.list \
  --capability @sdkwork/news-app-sdk#topics.list \
  --capability @sdkwork/news-app-sdk#topics.items.list \
  --capability @sdkwork/news-app-sdk#feed.personalized.list \
  --capability @sdkwork/news-app-sdk#items.related.list \
  --capability @sdkwork/news-app-sdk#trending.list \
  --capability @sdkwork/news-app-sdk#search.list \
  --capability @sdkwork/news-app-sdk#search.suggestions.list \
  --capability @sdkwork/news-app-sdk#alerts.breaking.list \
  --capability @sdkwork/news-app-sdk#digests.list \
  --capability @sdkwork/news-app-sdk#trust.item.retrieve \
  --capability @sdkwork/news-app-sdk#factChecks.list \
  --capability @sdkwork/news-app-sdk#corrections.list \
  --capability @sdkwork/news-app-sdk#live.events.list \
  --capability @sdkwork/news-app-sdk#live.events.retrieve \
  --capability @sdkwork/news-app-sdk#live.updates.list \
  --capability @sdkwork/news-app-sdk#favorites.list \
  --capability @sdkwork/news-app-sdk#favorites.create \
  --capability @sdkwork/news-app-sdk#favorites.delete \
  --capability @sdkwork/news-app-sdk#follows.list \
  --capability @sdkwork/news-app-sdk#follows.create \
  --capability @sdkwork/news-app-sdk#follows.delete \
  --capability @sdkwork/news-app-sdk#interests.list \
  --capability @sdkwork/news-app-sdk#interests.update \
  --capability @sdkwork/news-app-sdk#notification.subscriptions.list \
  --capability @sdkwork/news-app-sdk#notification.subscriptions.update \
  --capability @sdkwork/news-app-sdk#notification.subscriptions.delete \
  --capability @sdkwork/news-app-sdk#history.list \
  --capability @sdkwork/news-app-sdk#comments.list \
  --capability @sdkwork/news-app-sdk#comments.create \
  --capability @sdkwork/news-app-sdk#reactions.update \
  --capability @sdkwork/news-app-sdk#reports.create \
  --capability @sdkwork/news-app-sdk#feedback.create \
  --capability @sdkwork/news-app-sdk#events.create \
  --capability @sdkwork/knowledgebase-app-sdk#spaces.list \
  --capability @sdkwork/knowledgebase-app-sdk#spaces.create \
  --capability @sdkwork/knowledgebase-app-sdk#ingests.create \
  --capability @sdkwork/knowledgebase-app-sdk#ingests.retrieve \
  --capability @sdkwork/knowledgebase-app-sdk#documents.list \
  --capability @sdkwork/knowledgebase-app-sdk#documents.update \
  --capability @sdkwork/news-backend-sdk#alerts.breaking.cancel \
  --capability @sdkwork/news-backend-sdk#alerts.breaking.create \
  --capability @sdkwork/news-backend-sdk#alerts.breaking.management.list \
  --capability @sdkwork/news-backend-sdk#alerts.breaking.publish \
  --capability @sdkwork/news-backend-sdk#alerts.breaking.update \
  --capability @sdkwork/news-backend-sdk#authors.create \
  --capability @sdkwork/news-backend-sdk#authors.delete \
  --capability @sdkwork/news-backend-sdk#authors.management.list \
  --capability @sdkwork/news-backend-sdk#authors.update \
  --capability @sdkwork/news-backend-sdk#categories.create \
  --capability @sdkwork/news-backend-sdk#categories.delete \
  --capability @sdkwork/news-backend-sdk#categories.management.list \
  --capability @sdkwork/news-backend-sdk#categories.update \
  --capability @sdkwork/news-backend-sdk#channels.create \
  --capability @sdkwork/news-backend-sdk#channels.delete \
  --capability @sdkwork/news-backend-sdk#channels.management.list \
  --capability @sdkwork/news-backend-sdk#channels.update \
  --capability @sdkwork/news-backend-sdk#comments.moderation.list \
  --capability @sdkwork/news-backend-sdk#comments.moderation.update \
  --capability @sdkwork/news-backend-sdk#corrections.archive \
  --capability @sdkwork/news-backend-sdk#corrections.create \
  --capability @sdkwork/news-backend-sdk#corrections.management.list \
  --capability @sdkwork/news-backend-sdk#corrections.publish \
  --capability @sdkwork/news-backend-sdk#digests.create \
  --capability @sdkwork/news-backend-sdk#digests.items.create \
  --capability @sdkwork/news-backend-sdk#digests.management.list \
  --capability @sdkwork/news-backend-sdk#digests.publish \
  --capability @sdkwork/news-backend-sdk#experiments.archive \
  --capability @sdkwork/news-backend-sdk#experiments.create \
  --capability @sdkwork/news-backend-sdk#experiments.management.list \
  --capability @sdkwork/news-backend-sdk#experiments.update \
  --capability @sdkwork/news-backend-sdk#factChecks.archive \
  --capability @sdkwork/news-backend-sdk#factChecks.create \
  --capability @sdkwork/news-backend-sdk#factChecks.management.list \
  --capability @sdkwork/news-backend-sdk#factChecks.publish \
  --capability @sdkwork/news-backend-sdk#feed.candidates.delete \
  --capability @sdkwork/news-backend-sdk#feed.candidates.list \
  --capability @sdkwork/news-backend-sdk#feed.candidates.update \
  --capability @sdkwork/news-backend-sdk#interests.delete \
  --capability @sdkwork/news-backend-sdk#interests.management.list \
  --capability @sdkwork/news-backend-sdk#interests.rebuild \
  --capability @sdkwork/news-backend-sdk#items.archive \
  --capability @sdkwork/news-backend-sdk#items.create \
  --capability @sdkwork/news-backend-sdk#items.delete \
  --capability @sdkwork/news-backend-sdk#items.editorialReadiness.retrieve \
  --capability @sdkwork/news-backend-sdk#items.feature \
  --capability @sdkwork/news-backend-sdk#items.management.list \
  --capability @sdkwork/news-backend-sdk#items.media.create \
  --capability @sdkwork/news-backend-sdk#items.media.delete \
  --capability @sdkwork/news-backend-sdk#items.media.list \
  --capability @sdkwork/news-backend-sdk#items.metrics.list \
  --capability @sdkwork/news-backend-sdk#items.metrics.rebuild \
  --capability @sdkwork/news-backend-sdk#items.metrics.retrieve \
  --capability @sdkwork/news-backend-sdk#items.publish \
  --capability @sdkwork/news-backend-sdk#items.schedule \
  --capability @sdkwork/news-backend-sdk#items.update \
  --capability @sdkwork/news-backend-sdk#items.versions.create \
  --capability @sdkwork/news-backend-sdk#items.versions.list \
  --capability @sdkwork/news-backend-sdk#live.events.close \
  --capability @sdkwork/news-backend-sdk#live.events.create \
  --capability @sdkwork/news-backend-sdk#live.events.management.list \
  --capability @sdkwork/news-backend-sdk#live.events.publish \
  --capability @sdkwork/news-backend-sdk#live.events.update \
  --capability @sdkwork/news-backend-sdk#live.items.create \
  --capability @sdkwork/news-backend-sdk#live.updates.create \
  --capability @sdkwork/news-backend-sdk#live.updates.publish \
  --capability @sdkwork/news-backend-sdk#live.updates.update \
  --capability @sdkwork/news-backend-sdk#moderation.cases.list \
  --capability @sdkwork/news-backend-sdk#moderation.cases.retrieve \
  --capability @sdkwork/news-backend-sdk#moderation.cases.update \
  --capability @sdkwork/news-backend-sdk#notification.subscriptions.delete \
  --capability @sdkwork/news-backend-sdk#notification.subscriptions.management.list \
  --capability @sdkwork/news-backend-sdk#reports.management.list \
  --capability @sdkwork/news-backend-sdk#reports.update \
  --capability @sdkwork/news-backend-sdk#search.events.list \
  --capability @sdkwork/news-backend-sdk#search.projections.rebuild \
  --capability @sdkwork/news-backend-sdk#search.suggestions.delete \
  --capability @sdkwork/news-backend-sdk#search.suggestions.management.list \
  --capability @sdkwork/news-backend-sdk#search.suggestions.update \
  --capability @sdkwork/news-backend-sdk#sources.create \
  --capability @sdkwork/news-backend-sdk#sources.delete \
  --capability @sdkwork/news-backend-sdk#sources.management.list \
  --capability @sdkwork/news-backend-sdk#sources.update \
  --capability @sdkwork/news-backend-sdk#topics.create \
  --capability @sdkwork/news-backend-sdk#topics.delete \
  --capability @sdkwork/news-backend-sdk#topics.management.list \
  --capability @sdkwork/news-backend-sdk#topics.update \
  --capability @sdkwork/news-backend-sdk#trending.metrics.list \
  --capability @sdkwork/news-backend-sdk#trending.metrics.update \
  --capability @sdkwork/news-backend-sdk#trust.items.retrieve \
  --capability @sdkwork/news-backend-sdk#trust.items.update \
  --capability @sdkwork/news-backend-sdk#trust.sources.management.list \
  --capability @sdkwork/news-backend-sdk#trust.sources.update
```

`add-user` writes the profile into `<root>/config.json` and rejects wildcards, raw URLs, and service
accounts. The knowledge-base references are optional for a profile that never persists news; grant
the news reader/engagement subset for a read-only operator. Add capabilities later with:

```bash
node <sdkwork-specs>/tools/skill-user.mjs grant --user content-operator \
  --capability @sdkwork/knowledgebase-app-sdk#spaces.list
```

The equivalent manual edit is a `users` entry in `config.json` as defined by `SKILL_USER_SPEC.md`
section 3. Do not put any token or password in that file.

## 1.1 Permission Tiers (Least Privilege)

The news skill is one skill but its capabilities split into three families. Grant only what the profile
actually performs; do not give an editor or administrator capability set to a reader profile.

| Tier | Capability family | Typical actions |
| --- | --- | --- |
| Reader | `@sdkwork/news-app-sdk#...` | discover/read, favorites, follows, interests, notifications, history, comments/reactions/reports/feedback/events |
| Knowledge persistence | `@sdkwork/knowledgebase-app-sdk#...` | `spaces.list`, `spaces.create`, `ingests.create`, `ingests.retrieve`, `documents.list`, `documents.update` |
| Newsroom editor / admin | `@sdkwork/news-backend-sdk#...` | item create/update/schedule/publish/archive/feature/delete, taxonomy, moderation, trust, fact checks, corrections, alerts, digests, live events, growth operations |

Rules:

- Reader profiles `MUST NOT` receive backend operation references; a reader skill user needs no
  `@sdkwork/news-backend-sdk#...` grant.
- Backend references are exact per operation. Grant the smallest set needed for the editor's role
  (for example only `items.create`, `items.update`, `items.editorialReadiness.retrieve`,
  `items.schedule`, `items.publish`) and add moderation, trust, distribution, or growth references
  only when that role owns them.
- Backend operations require current backend-admin authorization from `sdkwork-news`; the profile
  allowlist is necessary but not sufficient. The host must verify it on every call and fail closed.
- This skill resolves exactly the `content-operator` profile declared in `SKILL.md`. A deployment
  that needs editor permissions must grant the backend references to `content-operator` only when
  its bound account is currently authorized for them. Additional profiles (for other skills or
  owners) may be signed in at the same time with their own session slots and allowlists; this skill
  never switches to them automatically.

## 2. Sign in and reuse BirdCoder's login

1. **If BirdCoder is already signed in as the bound account** (the host session's verified principal
   equals `account.userId`), the runtime reuses that existing session automatically. No additional
   login is needed and no token is copied.
2. **Otherwise**, sign in through BirdCoder's existing OAuth login surface as the content-operations
   account. The host runs Authorization Code + PKCE and stores the resulting session in
   `<root>/sessions/content-operator.json` after confirming that the session principal matches
   `account.userId`. If the host exports that session for binding, record it with:

   ```bash
   node <sdkwork-specs>/tools/skill-user.mjs bind-session --user content-operator \
     --file <host-exported-session.json>
   ```

3. **Multiple users at the same time**: keep another profile (for example `news-reviewer`) in the
   same `config.json`; each profile has its own session slot and capability allowlist. Signing in or
   out of one profile does not disturb the other. Each skill invocation resolves exactly one profile
   from its `user` declaration; the runtime never picks the first, last, or most recently signed-in
   account and never falls back to another profile.
4. **If BirdCoder is signed in as a different account**, the runtime does not substitute it. It uses
   `content-operator`'s own session (if signed in) or returns `auth-required` so you can sign in as
   the bound account.

The skill and the conversation never see the token, authorization code, PKCE verifier, or cookie.
Do not paste any of them into the conversation, a file, or a skill argument.

## 3. Verify

```bash
node <sdkwork-specs>/tools/skill-user.mjs status
node <sdkwork-specs>/tools/skill-user.mjs verify --user content-operator \
  --sdk @sdkwork/news-app-sdk --operation overview.retrieve
node <sdkwork-specs>/tools/skill-user.mjs login-guide --user content-operator
```

`status` prints each profile and whether its session is available from `host-reuse` or
`profile-session`; it never prints a token. `verify` exits `0` only when the profile resolves and
the exact capability is granted. After verification, retry the skill preflight
(`node scripts/check.mjs`).

## 4. Typed outcomes and what to tell the user

| Outcome | Meaning | Action |
| --- | --- | --- |
| `context-required` / `skill_user.config_unavailable` | No configuration file at `details.configPath` | Run `add-user` as above. |
| `context-required` / `skill_user.not_configured` | `content-operator` is not in the configuration | Add the profile with the bound account and capabilities. |
| `context-required` / `skill_user.account_unbound` | The profile has no `account.userId` | Set the decimal IAM user id of the content-operations account. |
| `context-required` / `skill_user.session_principal_mismatch` | The stored session belongs to another account | Remove that session with `sign-out-local --user content-operator` and sign in as the bound account. |
| `auth-required` / `skill_user.session_required` | No matching host login and no dedicated session | Reuse a host login for the bound account or sign in through BirdCoder's OAuth surface. |
| `permission-denied` / `skill_user.capability_not_granted` | The profile lacks an exact operation, for example `spaces.create` | Grant the reference shown in `details.capability`. |
| `permission-denied` from the service | The signed-in account lacks current news/knowledge-base permission | Grant the role/membership in the owning service; do not retry as another user. |

Never ask for a password, verification code, cookie, access token, auth token, refresh token, API
key, authorization code, or private certificate. User sign-in happens only through the host's
trusted surface (`SKILL_USER_SPEC.md` section 5).
