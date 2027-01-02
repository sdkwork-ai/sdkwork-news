import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, "..");
const skillDir = path.join(repoRoot, "skills", "news-management");
const NEWS_SDK = "@sdkwork/news-app-sdk";
const BACKEND_SDK = "@sdkwork/news-backend-sdk";
const KB_SDK = "@sdkwork/knowledgebase-app-sdk";

function bridgeSource() {
  return [
    "import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'",
    "const chunks = []",
    "for await (const chunk of process.stdin) chunks.push(chunk)",
    "const request = JSON.parse(Buffer.concat(chunks).toString('utf8'))",
    "if (process.env.SKILL_TEST_CAPTURE) appendFileSync(process.env.SKILL_TEST_CAPTURE, JSON.stringify(request) + '\\n')",
    "const stateFile = process.env.SKILL_TEST_STATE",
    "const state = JSON.parse(readFileSync(stateFile, 'utf8'))",
    "function save() { writeFileSync(stateFile, JSON.stringify(state)) }",
    "const ok = (result) => process.stdout.write(JSON.stringify({ protocolVersion: '1.0', requestId: request.requestId, status: 'ok', result }))",
    "const fail = (status, code) => { save(); process.stdout.write(JSON.stringify({ protocolVersion: '1.0', requestId: request.requestId, status, error: { code, message: 'test failure', retryable: false } })) }",
    "const mode = process.env.SKILL_TEST_MODE || ''",
    "const sdk = request.target.sdk",
    "const operationId = request.target.operationId",
    "const input = request.input || {}",
    "const page = (items) => ({ items, pageInfo: { mode: 'cursor', hasMore: false } })",
    "const item1 = { id: 'n1', title: 'Alpha', summary: 'Summary A', body: 'Body A', slug: 'alpha', categoryId: 'cat1', status: 'published', publishedAt: '2026-01-01T00:00:00Z', authorName: 'Ann', tags: ['tech'] }",
    "const item2 = { id: 'n2', title: 'Beta', summary: 'Summary B', slug: 'beta', categoryId: 'cat2', status: 'published', publishedAt: '2026-01-02T00:00:00Z' }",
    "if (mode === 'auth-required') { fail('auth-required', 'iam.login_required') }",
    "else if (mode === 'context-required') { fail('context-required', 'skill_user.not_configured') }",
    "else if (mode === 'permission-denied' && operationId === 'ingests.create') { fail('permission-denied', 'skill_user.capability_not_granted') }",
    "else if (mode === 'host-gap') { fail('invalid-input', 'generation.invalid_input') }",
    "else if (sdk === '@sdkwork/knowledgebase-app-sdk') {",
    "  if (operationId === 'spaces.list') {",
    "    if (mode === 'spaces-paginate') {",
    "      if (input.query.cursor === 's2') ok(page([{ id: '20', name: '新闻', category: 'news', status: 'active' }]))",
    "      else ok({ items: [{ id: '10', name: 'Other', category: 'news', status: 'active' }], pageInfo: { mode: 'cursor', hasMore: true, nextCursor: 's2' } })",
    "    } else ok(page(state.spaces))",
    "  }",
    "  else if (operationId === 'spaces.create') {",
    "    if (mode === 'create-conflict' && !state.conflictReturned) {",
    "      state.conflictReturned = true",
    "      state.spaces.push({ id: '88', name: input.body.name, category: 'news', status: 'active' })",
    "      fail('conflict', 'news.space_conflict')",
    "    } else {",
    "      const space = { id: '77', name: input.body.name, category: 'news', scope: input.body.scope || 'team', status: 'active' }",
    "      state.spaces.push(space)",
    "      save()",
    "      ok(space)",
    "    }",
    "  } else if (operationId === 'ingests.create') {",
    "    state.createCount = (state.createCount || 0) + 1",
    "    if (mode === 'article-invalid' && state.createCount === 2) { fail('invalid-input', 'news.test_article_invalid') }",
    "    else {",
    "      const id = 'ingest-' + state.nextIngest",
    "      state.nextIngest += 1",
    "      state.ingests[id] = { id, spaceId: input.body.spaceId, title: input.body.title, idempotencyKey: input.body.idempotencyKey, state: 'queued' }",
    "      save()",
    "      ok(state.ingests[id])",
    "    }",
    "  } else if (operationId === 'ingests.retrieve') {",
    "    const job = state.ingests[input.path.ingestId]",
    "    if (!job) fail('not-found', 'news.test_ingest_not_found')",
    "    else {",
    "      if (job.state !== 'succeeded') {",
    "        job.state = 'succeeded'",
    "        const document = { id: String(state.nextDoc), spaceId: job.spaceId, title: job.title, contentState: 'ready', indexState: 'ready' }",
    "        state.nextDoc += 1",
    "        state.documents.push(document)",
    "        save()",
    "      }",
    "      ok(job)",
    "    }",
    "  } else if (operationId === 'documents.list') {",
    "    ok(page(state.documents.filter((document) => document.spaceId === input.query.spaceId)))",
    "  } else if (operationId === 'documents.update') {",
    "    const document = state.documents.find((entry) => entry.id === input.path.documentId)",
    "    if (!document) fail('not-found', 'news.test_document_not_found')",
    "    else { document.visibility = input.body.visibility; save(); ok(document) }",
    "  } else fail('failed', 'test.unexpected_kb_operation')",
    "} else if (sdk === '@sdkwork/news-app-sdk') {",
    "  if (operationId === 'overview.retrieve') ok({ totalItems: 2 })",
    "  else if (operationId === 'search.list') {",
    "    if (mode === 'paginate') {",
    "      if (input.query.cursor === 'p2') ok(page([{ item: item2, score: 0.5 }]))",
    "      else ok({ items: [{ item: item1, score: 0.9, highlight: 'Alpha' }], pageInfo: { mode: 'cursor', hasMore: true, nextCursor: 'p2' } })",
    "    } else ok(page([{ item: item1, score: 0.9, highlight: 'Alpha' }, { item: item2, score: 0.5 }]))",
    "  }",
    "  else if (operationId === 'items.list') ok(page([item1, item2]))",
    "  else if (operationId === 'items.retrieve') ok(input.path.itemId === 'n2' ? { ...item2, body: 'Full body B' } : item1)",
    "  else if (operationId === 'items.bySlug.retrieve') ok(item1)",
    "  else if (operationId === 'trending.list') ok(page([item1]))",
    "  else if (operationId === 'channels.feed.list') ok(page([{ item: item1, channelId: 'ch1', rank: 1, reason: 'test' }]))",
    "  else if (operationId === 'topics.items.list') ok(page([item1]))",
    "  else if (operationId === 'items.related.list') ok(page([item2]))",
    "  else if (operationId === 'search.suggestions.list') ok(page([{ suggestion: 'alpha' }]))",
    "  else if (operationId === 'favorites.list') ok(page([{ itemId: 'n1' }]))",
    "  else if (operationId === 'favorites.create') ok({ itemId: input.path.itemId })",
    "  else if (operationId === 'favorites.delete') ok({ deleted: true })",
    "  else if (operationId === 'follows.list') ok(page([{ id: 'follow-1', targetType: 'topic', targetId: 't1' }]))",
    "  else if (operationId === 'follows.create') ok({ id: 'follow-2', ...input.body })",
    "  else if (operationId === 'follows.delete') ok({ deleted: true })",
    "  else if (operationId === 'interests.list') ok(page([]))",
    "  else if (operationId === 'interests.update') ok(input.body)",
    "  else if (operationId === 'notification.subscriptions.list') ok(page([]))",
    "  else if (operationId === 'notification.subscriptions.update') ok({ id: 'sub-1', ...input.body })",
    "  else if (operationId === 'notification.subscriptions.delete') ok({ deleted: true })",
    "  else if (operationId === 'history.list') ok(page([item1]))",
    "  else if (operationId === 'comments.list') ok(page([{ id: 'c1', body: 'Hello' }]))",
    "  else if (operationId === 'comments.create') ok({ id: 'c2', ...input.body })",
    "  else if (operationId === 'reactions.update') ok({ itemId: input.path.itemId, ...input.body })",
    "  else if (operationId === 'reports.create') ok({ id: 'r1', ...input.body })",
    "  else if (operationId === 'feedback.create') ok({ id: 'f1', ...input.body })",
    "  else if (operationId === 'events.create') ok({ id: 'e1', ...input.body })",
    "  else if (operationId.endsWith('.list') || operationId === 'categories.list') ok(page([]))",
    "  else if (operationId.endsWith('.retrieve')) ok({ id: input.path?.itemId ?? input.path?.eventId ?? 'x' })",
    "  else fail('failed', 'test.unexpected_news_operation')",
    "} else if (sdk === '@sdkwork/news-backend-sdk') {",
    "  if (operationId === 'items.editorialReadiness.retrieve') {",
    "    if (mode === 'not-ready') ok({ ready: false, canPublish: false, canSchedule: false, canArchive: false, canFeature: false, issues: ['missing title'] })",
    "    else ok({ ready: true, canPublish: true, canSchedule: true, canArchive: true, canFeature: true, issues: [] })",
    "  } else if (operationId === 'items.create') ok({ id: 'item-1', title: input.body.title, status: 'draft' })",
    "  else if (operationId === 'items.update') ok({ id: input.path.itemId, ...input.body })",
    "  else if (operationId === 'items.publish') ok({ id: input.path.itemId, status: 'published' })",
    "  else if (operationId === 'items.schedule') ok({ id: input.path.itemId, status: 'scheduled', scheduledFor: input.body.scheduledFor })",
    "  else if (operationId === 'items.archive') ok({ id: input.path.itemId, status: 'archived' })",
    "  else if (operationId === 'items.feature') ok({ id: input.path.itemId, featured: true })",
    "  else if (operationId === 'items.delete') ok({ deleted: true })",
    "  else if (operationId === 'items.management.list') ok(page([item1, item2]))",
    "  else if (operationId.endsWith('.list')) ok(page([]))",
    "  else if (operationId.endsWith('.retrieve')) ok({ id: input.path?.itemId ?? 'x' })",
    "  else ok({ accepted: true })",
    "} else fail('failed', 'test.unexpected_sdk')",
    "",
  ].join("\n");
}

function createHarness({ spaces = [], mode = "" } = {}) {
  const root = mkdtempSync(path.join(os.tmpdir(), "sdkwork-news-management-"));
  const bridge = path.join(root, "bridge.mjs");
  const capture = path.join(root, "requests.jsonl");
  const stateFile = path.join(root, "state.json");
  writeFileSync(bridge, bridgeSource(), "utf8");
  writeFileSync(stateFile, JSON.stringify({
    spaces,
    nextIngest: 1,
    nextDoc: 100,
    ingests: {},
    documents: [],
    conflictReturned: false,
    createCount: 0,
  }), "utf8");
  return { root, bridge, capture, stateFile, mode };
}

function run(harness, script, input, extraEnv = {}) {
  const env = { ...process.env };
  delete env.DSH_SDKWORK_CAPABILITY_URL;
  delete env.DSH_SDKWORK_CAPABILITY_TOKEN;
  return spawnSync(process.execPath, [path.join(skillDir, "scripts", script)], {
    cwd: repoRoot,
    encoding: "utf8",
    input: JSON.stringify(input),
    env: {
      ...env,
      SDKWORK_CAPABILITY_BIN: harness.bridge,
      SKILL_TEST_CAPTURE: harness.capture,
      SKILL_TEST_STATE: harness.stateFile,
      ...(harness.mode === "" ? {} : { SKILL_TEST_MODE: harness.mode }),
      ...extraEnv,
    },
    windowsHide: true,
  });
}

function output(result) {
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return JSON.parse(result.stdout);
}

function captured(harness) {
  if (!existsSync(harness.capture)) return [];
  return readFileSync(harness.capture, "utf8").trim().split("\n").filter(Boolean).map((line) => JSON.parse(line));
}

function article(title, suffix = title) {
  return {
    title,
    markdown: `# ${title}\n\nBody for ${title}.`,
    sourceUrl: `https://news.example.com/${encodeURIComponent(suffix)}`,
  };
}

test("preflight checks news access and optional knowledge-base access", () => {
  const harness = createHarness();
  try {
    const response = output(run(harness, "check.mjs", { includeKnowledgeBase: true, includeEditorial: true }));
    assert.equal(response.status, "ok");
    assert.equal(response.result.skillUser, "content-operator");
    assert.equal(response.result.news.ready, true);
    assert.equal(response.result.editorial.ready, true);
    assert.equal(response.result.knowledgeBase.ready, true);
    assert.equal(response.result.knowledgeBase.spacesFound, 0);
    const requests = captured(harness);
    assert.deepEqual(requests.map((request) => request.target.operationId), ["overview.retrieve", "items.management.list", "spaces.list"]);
    assert.equal(requests[0].target.sdk, NEWS_SDK);
    assert.equal(requests[0].target.surface, "app");
    assert.equal(requests[1].target.sdk, BACKEND_SDK);
    assert.equal(requests[1].target.surface, "backend");
    assert.equal(requests[2].target.sdk, KB_SDK);
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("discover maps search and channel requests and normalizes items", () => {
  const harness = createHarness();
  try {
    const search = output(run(harness, "discover.mjs", { mode: "search", q: "alpha", pageSize: 5 }));
    assert.equal(search.status, "ok");
    assert.equal(search.result.operationId, "search.list");
    assert.equal(search.result.data.items[0].item.title, "Alpha");
    assert.equal(search.result.data.items[0].score, 0.9);
    assert.equal(search.result.data.items[0].highlight, "Alpha");
    const channel = output(run(harness, "discover.mjs", { mode: "channel", channelId: "ch1", limit: 1 }));
    assert.equal(channel.result.operationId, "channels.feed.list");
    assert.equal(channel.result.data.items[0].item.id, "n1");
    assert.equal(channel.result.data.items[0].channelId, "ch1");
    const item = output(run(harness, "discover.mjs", { mode: "item", itemId: "n2" }));
    assert.equal(item.result.operationId, "items.retrieve");
    assert.equal(item.result.data.title, "Beta");
    const requests = captured(harness);
    assert.equal(requests[0].target.operationId, "search.list");
    assert.equal(requests[0].input.query.q, "alpha");
    assert.equal(requests[0].input.query.pageSize, 5);
    assert.equal(requests[1].target.operationId, "channels.feed.list");
    assert.equal(requests[1].input.path.channelId, "ch1");
    assert.equal(requests[2].target.operationId, "items.retrieve");
    assert.equal(requests[2].input.path.itemId, "n2");
    assert.equal(output(run(harness, "discover.mjs", { mode: "unknown" })).error.code, "news.invalid_field");
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("personalize maps favorites, follows, interests, notifications, and history", () => {
  const harness = createHarness();
  try {
    assert.equal(output(run(harness, "personalize.mjs", { mode: "favorites", action: "add", itemId: "n1" })).result.operationId, "favorites.create");
    assert.equal(output(run(harness, "personalize.mjs", { mode: "favorites", action: "remove", itemId: "n1" })).result.operationId, "favorites.delete");
    const follow = output(run(harness, "personalize.mjs", { mode: "follows", action: "add", targetType: "topic", targetId: "t1" }));
    assert.equal(follow.result.operationId, "follows.create");
    const interest = output(run(harness, "personalize.mjs", { mode: "interests", action: "upsert", targetType: "tag", targetId: "tech", affinityScore: 0.8, confidence: 0.9, source: "explicit" }));
    assert.equal(interest.result.operationId, "interests.update");
    const notification = output(run(harness, "personalize.mjs", { mode: "notifications", action: "upsert", targetType: "topic", targetId: "t1", channel: "in_app", frequency: "daily" }));
    assert.equal(notification.result.operationId, "notification.subscriptions.update");
    assert.equal(output(run(harness, "personalize.mjs", { mode: "history", action: "list" })).result.operationId, "history.list");
    const requests = captured(harness);
    assert.deepEqual(requests.map((request) => request.target.operationId), [
      "favorites.create", "favorites.delete", "follows.create", "interests.update", "notification.subscriptions.update", "history.list",
    ]);
    assert.equal(requests[0].input.path.itemId, "n1");
    assert.deepEqual(requests[2].input.body, { targetType: "topic", targetId: "t1" });
    assert.equal(requests[3].input.body.affinityScore, 0.8);
    assert.equal(requests[4].input.body.frequency, "daily");
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("engage maps comments, reactions, reports, feedback, and events", () => {
  const harness = createHarness();
  try {
    assert.equal(output(run(harness, "engage.mjs", { mode: "comments", action: "list", itemId: "n1" })).result.operationId, "comments.list");
    assert.equal(output(run(harness, "engage.mjs", { mode: "comments", action: "create", itemId: "n1", body: "Nice" })).error.code, "news.confirmation_required");
    assert.equal(output(run(harness, "engage.mjs", { mode: "comments", action: "create", itemId: "n1", body: "Nice", confirm: true })).result.operationId, "comments.create");
    assert.equal(output(run(harness, "engage.mjs", { mode: "reaction", itemId: "n1", reactionType: "like", confirm: true })).result.operationId, "reactions.update");
    assert.equal(output(run(harness, "engage.mjs", { mode: "report", targetType: "item", targetId: "n1", reason: "spam", confirm: true })).result.operationId, "reports.create");
    assert.equal(output(run(harness, "engage.mjs", { mode: "feedback", targetType: "item", targetId: "n1", feedbackType: "not_interested", confirm: true })).result.operationId, "feedback.create");
    const event = output(run(harness, "engage.mjs", { mode: "event", itemId: "n1", eventType: "click", occurredAt: "2026-01-02T00:00:00Z" }));
    assert.equal(event.result.operationId, "events.create");
    assert.equal(output(run(harness, "engage.mjs", { mode: "event", itemId: "n1", eventType: "click", occurredAt: "not-a-date" })).error.code, "news.invalid_occurred_at");
    const requests = captured(harness);
    assert.equal(requests[1].input.body.body, "Nice");
    assert.equal(requests[2].input.body.reactionType, "like");
    assert.equal(requests[3].input.body.reason, "spam");
    assert.equal(requests[5].input.body.eventType, "click");
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("collect with persist none returns news without any knowledge-base write", () => {
  const harness = createHarness();
  try {
    const response = output(run(harness, "collect.mjs", { source: "news", query: "alpha", limit: 2, persist: "none" }));
    assert.equal(response.status, "ok");
    assert.equal(response.result.persist, "none");
    assert.equal(response.result.items.length, 2);
    assert.equal(response.result.items[0].title, "Alpha");
    assert.equal(response.result.items[0].markdown.includes("Body A"), true);
    assert.equal(response.result.space, undefined);
    const requests = captured(harness);
    assert.deepEqual(requests.map((request) => request.target.operationId), ["search.list"]);
    assert.equal(requests.every((request) => request.target.sdk === NEWS_SDK), true);
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("collect hydrates selected news items when requested", () => {
  const harness = createHarness();
  try {
    const response = output(run(harness, "collect.mjs", { source: "news", query: "alpha", limit: 2, hydrate: true, persist: "none" }));
    assert.equal(response.status, "ok");
    assert.equal(response.result.items[1].markdown.includes("Full body B"), true);
    const requests = captured(harness);
    assert.deepEqual(requests.map((request) => request.target.operationId), ["search.list", "items.retrieve"]);
    assert.equal(requests[1].input.path.itemId, "n2");
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("collect with persist knowledge-base creates the news space and writes every article to it", () => {
  const harness = createHarness();
  try {
    const response = output(run(harness, "collect.mjs", {
      source: "external",
      persist: "knowledge-base",
      items: [article("Market opens higher"), article("Rain expected")],
    }));
    assert.equal(response.status, "ok");
    assert.equal(response.result.space.spaceId, "77");
    assert.equal(response.result.space.created, true);
    assert.equal(response.result.saved, 2);
    assert.equal(response.result.failed, 0);
    assert.equal(response.result.results[0].document.spaceId, "77");
    assert.equal(response.result.results[1].document.spaceId, "77");
    assert.ok(response.result.results[0].idempotencyKey.startsWith("news-"));
    const requests = captured(harness);
    assert.deepEqual(requests.map((request) => request.target.operationId), [
      "spaces.list", "spaces.create",
      "ingests.create", "ingests.retrieve", "documents.list",
      "ingests.create", "ingests.retrieve", "documents.list",
    ]);
    assert.equal(requests[0].input.query.category, "news");
    assert.equal(requests[1].input.body.category, "news");
    for (const request of requests.filter((entry) => entry.target.operationId === "ingests.create")) {
      assert.equal(request.input.body.spaceId, "77");
    }
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("collect reuses an existing news space and news search results", () => {
  const harness = createHarness({ spaces: [{ id: "20", name: "新闻", category: "news", status: "active" }] });
  try {
    const response = output(run(harness, "collect.mjs", {
      source: "news",
      query: "alpha",
      limit: 1,
      persist: "knowledge-base",
    }));
    assert.equal(response.status, "ok");
    assert.equal(response.result.space.spaceId, "20");
    assert.equal(response.result.space.created, false);
    assert.equal(response.result.saved, 1);
    const requests = captured(harness);
    assert.equal(requests.some((request) => request.target.operationId === "spaces.create"), false);
    const ingest = requests.find((request) => request.target.operationId === "ingests.create");
    assert.equal(ingest.input.body.spaceId, "20");
    assert.equal(ingest.input.body.spaceId, response.result.space.spaceId);
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("missing skill user returns the typed outcome and setup guide without writes", () => {
  const harness = createHarness({ mode: "context-required" });
  try {
    const response = output(run(harness, "collect.mjs", { source: "external", persist: "knowledge-base", items: [article("One")] }));
    assert.equal(response.status, "context-required");
    assert.equal(response.error.details.skillUser, "content-operator");
    assert.equal(response.error.details.setupGuide, "references/user-configuration.md");
    assert.deepEqual(captured(harness).map((request) => request.target.operationId), ["spaces.list"]);
    const discover = output(run(harness, "discover.mjs", { mode: "search", q: "alpha" }));
    assert.equal(discover.status, "context-required");
    assert.equal(discover.error.details.setupGuide, "references/user-configuration.md");
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("session-level failure while writing stops the batch and reports partial results", () => {
  const harness = createHarness({ mode: "permission-denied", spaces: [{ id: "20", name: "新闻", category: "news", status: "active" }] });
  try {
    const response = output(run(harness, "collect.mjs", { source: "external", persist: "knowledge-base", items: [article("First"), article("Second")] }));
    assert.equal(response.status, "permission-denied");
    assert.equal(response.error.details.skillUser, "content-operator");
    assert.equal(response.error.details.results.length, 1);
    assert.equal(response.error.details.saved, 0);
    assert.equal(captured(harness).filter((request) => request.target.operationId === "ingests.create").length, 1);
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("an article-level failure is reported while remaining articles continue", () => {
  const harness = createHarness({ mode: "article-invalid", spaces: [{ id: "20", name: "新闻", category: "news", status: "active" }] });
  try {
    const response = output(run(harness, "collect.mjs", { source: "external", persist: "knowledge-base", items: [article("First"), article("Second"), article("Third")] }));
    assert.equal(response.status, "ok");
    assert.equal(response.result.saved, 2);
    assert.equal(response.result.failed, 1);
    assert.deepEqual(response.result.results.map((entry) => entry.status), ["saved", "failed", "saved"]);
    assert.equal(response.result.results[1].outcome, "invalid-input");
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("collect rejects invalid batches before any capability call", () => {
  const harness = createHarness();
  try {
    assert.equal(output(run(harness, "collect.mjs", { source: "external", persist: "knowledge-base", items: [] })).error.code, "news.items_required");
    assert.equal(output(run(harness, "collect.mjs", { source: "external", persist: "knowledge-base", items: [{ title: "A" }] })).error.code, "news.content_required");
    assert.equal(output(run(harness, "collect.mjs", { source: "external", persist: "knowledge-base", items: [{ title: "A", markdown: "B", sourceUrl: "ftp://example.com/a" }] })).error.code, "news.invalid_url");
    assert.equal(output(run(harness, "collect.mjs", { source: "external", persist: "none", items: [{ title: "A", markdown: "B", publishedAt: "not-a-date" }] })).error.code, "news.invalid_date_time");
    assert.equal(output(run(harness, "collect.mjs", { source: "news", persist: "knowledge-base", items: [] })).error.code, "news.invalid_field");
    assert.equal(output(run(harness, "collect.mjs", { source: "external", persist: "knowledge-base", dedupe: false, items: [article("Same", "same"), article("Same again", "same")] })).error.code, "news.duplicate_idempotency_key");
    assert.deepEqual(captured(harness), []);
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("resume confirms a still-running ingestion without creating another", () => {
  const harness = createHarness({ spaces: [{ id: "20", name: "新闻", category: "news", status: "active" }] });
  try {
    const seeded = JSON.parse(readFileSync(harness.stateFile, "utf8"));
    seeded.ingests["ingest-9"] = { id: "ingest-9", spaceId: "20", title: "Resumed story", idempotencyKey: "news-key-9", state: "queued" };
    writeFileSync(harness.stateFile, JSON.stringify(seeded), "utf8");
    const response = output(run(harness, "resume.mjs", { ingestId: "ingest-9", spaceId: "20", title: "Resumed story", idempotencyKey: "news-key-9" }));
    assert.equal(response.status, "ok");
    assert.equal(response.result.ingestId, "ingest-9");
    assert.equal(response.result.state, "succeeded");
    assert.equal(response.result.idempotencyKey, "news-key-9");
    assert.ok(response.result.document.id);
    const requests = captured(harness);
    assert.deepEqual(requests.map((request) => request.target.operationId), ["ingests.retrieve", "documents.list"]);
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("editorial lifecycle reference covers publish and archive operations", () => {
  const text = readFileSync(path.join(skillDir, "references", "editorial-lifecycle.md"), "utf8");
  for (const operation of ["items.create", "items.publish", "items.schedule", "items.archive", "items.feature", "items.delete"]) {
    assert.ok(text.includes(operation), `editorial reference must mention ${operation}`);
  }
  assert.ok(text.includes("backend-api"));
  assert.ok(text.includes('surface: "app"'));
});

test("editorial item create, readiness, and confirmed publish use the backend surface", () => {
  const harness = createHarness();
  try {
    const created = output(run(harness, "editorial-item.mjs", {
      action: "create",
      item: { title: "Draft story", summary: "Summary", body: "Body", sourceUrl: "https://example.com/story", tags: ["tech"] },
    }));
    assert.equal(created.status, "ok");
    assert.equal(created.result.operationId, "items.create");
    assert.equal(created.result.data.id, "item-1");
    const noConfirm = output(run(harness, "editorial-item.mjs", { action: "publish", itemId: "item-1" }));
    assert.equal(noConfirm.status, "invalid-input");
    assert.equal(noConfirm.error.code, "news.confirmation_required");
    const published = output(run(harness, "editorial-item.mjs", { action: "publish", itemId: "item-1", confirm: true }));
    assert.equal(published.status, "ok");
    assert.equal(published.result.operationId, "items.publish");
    const requests = captured(harness);
    assert.deepEqual(requests.map((request) => request.target.operationId), ["items.create", "items.editorialReadiness.retrieve", "items.publish"]);
    assert.equal(requests.every((request) => request.target.sdk === BACKEND_SDK), true);
    assert.equal(requests.every((request) => request.target.surface === "backend"), true);
    assert.ok(requests[0].input.body.body.includes("Source: https://example.com/story"));
    assert.deepEqual(requests[0].input.body.tags, ["tech"]);
    assert.equal(requests[1].input.path.itemId, "item-1");
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("editorial readiness blocks an unready publish", () => {
  const harness = createHarness({ mode: "not-ready" });
  try {
    const response = output(run(harness, "editorial-item.mjs", { action: "publish", itemId: "item-1", confirm: true }));
    assert.equal(response.status, "conflict");
    assert.equal(response.error.code, "news.editorial_not_ready");
    assert.equal(response.error.details.readiness.ready, false);
    assert.deepEqual(captured(harness).map((request) => request.target.operationId), ["items.editorialReadiness.retrieve"]);
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("editorial schedule validates the future date, readiness, and confirmation", () => {
  const harness = createHarness();
  try {
    const past = output(run(harness, "editorial-item.mjs", { action: "schedule", itemId: "item-1", scheduledFor: "2020-01-01T00:00:00Z", confirm: true }));
    assert.equal(past.status, "invalid-input");
    assert.equal(past.error.code, "news.schedule_time_must_be_future");
    const noZone = output(run(harness, "editorial-item.mjs", { action: "schedule", itemId: "item-1", scheduledFor: "2099-01-01T00:00:00", confirm: true }));
    assert.equal(noZone.status, "invalid-input");
    assert.equal(noZone.error.code, "news.schedule_timezone_required");
    assert.deepEqual(captured(harness), []);
    const future = output(run(harness, "editorial-item.mjs", { action: "schedule", itemId: "item-1", scheduledFor: "2099-01-01T00:00:00Z", confirm: true }));
    assert.equal(future.status, "ok");
    assert.equal(future.result.operationId, "items.schedule");
    const requests = captured(harness);
    assert.deepEqual(requests.map((request) => request.target.operationId), ["items.editorialReadiness.retrieve", "items.schedule"]);
    assert.equal(requests[1].input.body.scheduledFor, "2099-01-01T00:00:00Z");
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("editorial taxonomy validates bodies and requires confirmation to delete", () => {
  const harness = createHarness();
  try {
    const created = output(run(harness, "editorial-taxonomy.mjs", { resource: "categories", action: "create", body: { slug: "world", title: "World", priority: 1 } }));
    assert.equal(created.status, "ok");
    assert.equal(created.result.operationId, "categories.create");
    const noConfirm = output(run(harness, "editorial-taxonomy.mjs", { resource: "categories", action: "delete", id: "cat-1" }));
    assert.equal(noConfirm.status, "invalid-input");
    assert.equal(noConfirm.error.code, "news.confirmation_required");
    const deleted = output(run(harness, "editorial-taxonomy.mjs", { resource: "categories", action: "delete", id: "cat-1", confirm: true }));
    assert.equal(deleted.status, "ok");
    assert.equal(deleted.result.operationId, "categories.delete");
    const badUrl = output(run(harness, "editorial-taxonomy.mjs", { resource: "sources", action: "create", body: { title: "Wire", homepageUrl: "ftp://example.com" } }));
    assert.equal(badUrl.status, "invalid-input");
    assert.equal(badUrl.error.code, "news.invalid_url");
    const requests = captured(harness);
    assert.deepEqual(requests.map((request) => request.target.operationId), ["categories.create", "categories.delete"]);
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("editorial trust validates fact checks and corrections and requires confirmation", () => {
  const harness = createHarness();
  try {
    const noConfirm = output(run(harness, "editorial-trust.mjs", { resource: "factChecks", action: "create", body: { claim: "A", verdict: "mixed", summary: "S" } }));
    assert.equal(noConfirm.status, "invalid-input");
    assert.equal(noConfirm.error.code, "news.confirmation_required");
    const missing = output(run(harness, "editorial-trust.mjs", { resource: "factChecks", action: "create", confirm: true, body: { claim: "A", verdict: "mixed" } }));
    assert.equal(missing.status, "invalid-input");
    assert.equal(missing.error.code, "news.required_field");
    const created = output(run(harness, "editorial-trust.mjs", { resource: "factChecks", action: "create", confirm: true, body: { claim: "A", verdict: "mixed", summary: "S", itemId: "item-1" } }));
    assert.equal(created.status, "ok");
    assert.equal(created.result.operationId, "factChecks.create");
    const correction = output(run(harness, "editorial-trust.mjs", { resource: "corrections", action: "create", confirm: true, body: { itemId: "item-1", correctionType: "correction", title: "Fix", body: "Corrected" } }));
    assert.equal(correction.status, "ok");
    assert.equal(correction.result.operationId, "corrections.create");
    const list = output(run(harness, "editorial-trust.mjs", { resource: "moderationCases", action: "list" }));
    assert.equal(list.status, "ok");
    const requests = captured(harness);
    assert.deepEqual(requests.map((request) => request.target.operationId), ["factChecks.create", "corrections.create", "moderation.cases.list"]);
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("editorial distribution validates alerts, digests, and confirms publish", () => {
  const harness = createHarness();
  try {
    const alert = output(run(harness, "editorial-distribution.mjs", { resource: "alerts", action: "create", body: { title: "Breaking", summary: "Alert", severity: "breaking", audienceType: "all", priority: 1 } }));
    assert.equal(alert.status, "ok");
    assert.equal(alert.result.operationId, "alerts.breaking.create");
    const noConfirm = output(run(harness, "editorial-distribution.mjs", { resource: "alerts", action: "publish", id: "alert-1" }));
    assert.equal(noConfirm.status, "invalid-input");
    assert.equal(noConfirm.error.code, "news.confirmation_required");
    const published = output(run(harness, "editorial-distribution.mjs", { resource: "alerts", action: "publish", id: "alert-1", confirm: true }));
    assert.equal(published.status, "ok");
    const digest = output(run(harness, "editorial-distribution.mjs", { resource: "digests", action: "create", body: { digestKey: "daily-1", title: "Daily", digestType: "daily" } }));
    assert.equal(digest.status, "ok");
    assert.equal(digest.result.operationId, "digests.create");
    const badTarget = output(run(harness, "editorial-distribution.mjs", { resource: "alerts", action: "create", body: { title: "Breaking", summary: "Alert", severity: "breaking", audienceType: "targeted", priority: 1 } }));
    assert.equal(badTarget.status, "invalid-input");
    assert.equal(badTarget.error.code, "news.required_field");
    const requests = captured(harness);
    assert.deepEqual(requests.map((request) => request.target.operationId), ["alerts.breaking.create", "alerts.breaking.publish", "digests.create"]);
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("editorial operations validate feed candidates and confirm archive/delete", () => {
  const harness = createHarness();
  try {
    const candidate = output(run(harness, "editorial-operations.mjs", {
      resource: "feedCandidates",
      action: "upsert",
      body: { streamKey: "home", itemId: "item-1", score: 10, reasonCode: "fresh", generatedAt: "2026-01-02T00:00:00Z" },
    }));
    assert.equal(candidate.status, "ok");
    assert.equal(candidate.result.operationId, "feed.candidates.update");
    const missingDate = output(run(harness, "editorial-operations.mjs", { resource: "feedCandidates", action: "upsert", body: { streamKey: "home", itemId: "item-1", score: 10, reasonCode: "fresh" } }));
    assert.equal(missingDate.status, "invalid-input");
    assert.equal(missingDate.error.code, "news.required_field");
    const noConfirm = output(run(harness, "editorial-operations.mjs", { resource: "experiments", action: "archive", id: "exp-1" }));
    assert.equal(noConfirm.status, "invalid-input");
    assert.equal(noConfirm.error.code, "news.confirmation_required");
    const archived = output(run(harness, "editorial-operations.mjs", { resource: "experiments", action: "archive", id: "exp-1", confirm: true }));
    assert.equal(archived.status, "ok");
    const requests = captured(harness);
    assert.deepEqual(requests.map((request) => request.target.operationId), ["feed.candidates.update", "experiments.archive"]);
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("discover follows cursors until the requested limit is filled", () => {
  const harness = createHarness({ mode: "paginate" });
  try {
    const response = output(run(harness, "discover.mjs", { mode: "search", q: "alpha", limit: 2 }));
    assert.equal(response.status, "ok");
    assert.equal(response.result.data.items.length, 2);
    assert.deepEqual(response.result.data.items.map((entry) => entry.item.title), ["Alpha", "Beta"]);
    const requests = captured(harness);
    assert.deepEqual(requests.map((request) => request.target.operationId), ["search.list", "search.list"]);
    assert.equal(requests[0].input.query.pageSize, 2);
    assert.equal(requests[0].input.query.cursor, undefined);
    assert.equal(requests[1].input.query.cursor, "p2");
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("collect paginates news searches", () => {
  const harness = createHarness({ mode: "paginate" });
  try {
    const response = output(run(harness, "collect.mjs", { source: "news", query: "alpha", limit: 2, persist: "none" }));
    assert.equal(response.status, "ok");
    assert.equal(response.result.items.length, 2);
    const requests = captured(harness);
    assert.deepEqual(requests.map((request) => request.target.operationId), ["search.list", "search.list"]);
    assert.equal(requests[1].input.query.cursor, "p2");
    assert.equal(requests[1].input.query.q, "alpha");
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("collect runs multiple queries and deduplicates across results", () => {
  const harness = createHarness();
  try {
    const response = output(run(harness, "collect.mjs", { source: "news", queries: ["alpha", "beta"], limit: 3, persist: "none" }));
    assert.equal(response.status, "ok");
    assert.equal(response.result.items.length, 2);
    const requests = captured(harness);
    assert.deepEqual(requests.map((request) => request.target.operationId), ["search.list", "search.list"]);
    assert.equal(requests[0].input.query.q, "alpha");
    assert.equal(requests[1].input.query.q, "beta");
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("collect deduplicates and applies date filters before saving", () => {
  const harness = createHarness();
  try {
    const deduped = output(run(harness, "collect.mjs", { source: "external", persist: "none", items: [article("Same", "same"), article("Same again", "same")] }));
    assert.equal(deduped.status, "ok");
    assert.equal(deduped.result.items.length, 1);
    assert.equal(deduped.result.duplicatesSkipped, 1);
    const filtered = output(run(harness, "collect.mjs", {
      source: "external",
      persist: "none",
      publishedAfter: "2025-01-01T00:00:00Z",
      items: [
        { title: "Old", markdown: "Old body", publishedAt: "2020-01-01T00:00:00Z" },
        { title: "New", markdown: "New body", publishedAt: "2026-01-01T00:00:00Z" },
      ],
    }));
    assert.equal(filtered.status, "ok");
    assert.equal(filtered.result.items.length, 1);
    assert.equal(filtered.result.items[0].title, "New");
    assert.equal(filtered.result.filteredOut, 1);
    const badRange = output(run(harness, "collect.mjs", {
      source: "external",
      persist: "none",
      publishedAfter: "2026-01-01T00:00:00Z",
      publishedBefore: "2020-01-01T00:00:00Z",
      items: [article("A")],
    }));
    assert.equal(badRange.status, "invalid-input");
    assert.equal(badRange.error.code, "news.invalid_date_range");
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("editorial scripts bind every materialized backend operation", () => {
  const openapi = JSON.parse(readFileSync(path.join(repoRoot, "apis", "backend-api", "content", "news-backend-api.openapi.json"), "utf8"));
  const ids = [];
  for (const item of Object.values(openapi.paths)) {
    for (const operation of Object.values(item)) {
      if (operation && operation.operationId) ids.push(operation.operationId);
    }
  }
  const scripts = readdirSync(path.join(skillDir, "scripts"))
    .filter((name) => name.endsWith(".mjs"))
    .map((name) => readFileSync(path.join(skillDir, "scripts", name), "utf8"))
    .join("\n");
  assert.equal(ids.length, 93);
  assert.deepEqual(ids.filter((id) => !scripts.includes(`'${id}'`)).sort(), []);
});

test("ingest creates newsroom drafts from external items without publishing", () => {
  const harness = createHarness();
  try {
    const response = output(run(harness, "ingest.mjs", {
      defaultCategoryId: "cat-world",
      items: [
        { title: "Raw story", summary: "Short", body: "Full body", sourceUrl: "https://example.com/a" },
        { title: "Raw story", summary: "Short", body: "Full body", sourceUrl: "https://example.com/a" },
      ],
    }));
    assert.equal(response.status, "ok");
    assert.equal(response.result.created, 1);
    assert.equal(response.result.failed, 0);
    assert.equal(response.result.duplicatesSkipped, 1);
    assert.equal(response.result.results[0].status, "draft");
    assert.equal(response.result.results[0].itemId, "item-1");
    const requests = captured(harness);
    assert.equal(requests.length, 2);
    assert.equal(requests[0].target.operationId, "items.management.list");
    assert.equal(requests[1].target.operationId, "items.create");
    assert.equal(requests[1].target.sdk, BACKEND_SDK);
    assert.equal(requests[1].target.surface, "backend");
    assert.equal(requests[1].input.body.categoryId, "cat-world");
    assert.ok(requests[1].input.body.body.includes("Source: https://example.com/a"));
    assert.equal(requests[1].input.body.summary, "Short");
    const missingContent = output(run(harness, "ingest.mjs", { items: [{ title: "No content" }] }));
    assert.equal(missingContent.status, "invalid-input");
    assert.equal(missingContent.error.code, "news.content_required");
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("a host without the news capability handler reports an actionable host gap", () => {
  const harness = createHarness({ mode: "host-gap" });
  try {
    const response = output(run(harness, "check.mjs", {}));
    assert.equal(response.status, "unavailable");
    assert.equal(response.error.code, "capability.host_target_unregistered");
    assert.equal(response.error.retryable, false);
    assert.equal(response.error.details.hostCode, "generation.invalid_input");
    assert.equal(response.error.details.setupGuide, "references/user-configuration.md");
    assert.equal(response.error.message.includes("raw HTTP"), true);
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

const EDITORIAL_COVERAGE = [
  ["editorial-item.mjs", { action: "list" }, "items.management.list"],
  ["editorial-item.mjs", { action: "create", item: { title: "T" } }, "items.create"],
  ["editorial-item.mjs", { action: "update", itemId: "item-1", item: { title: "T2" } }, "items.update"],
  ["editorial-item.mjs", { action: "delete", itemId: "item-1", confirm: true }, "items.delete"],
  ["editorial-item.mjs", { action: "publish", itemId: "item-1", confirm: true }, "items.publish"],
  ["editorial-item.mjs", { action: "schedule", itemId: "item-1", scheduledFor: "2099-01-01T00:00:00Z", confirm: true }, "items.schedule"],
  ["editorial-item.mjs", { action: "archive", itemId: "item-1", confirm: true }, "items.archive"],
  ["editorial-item.mjs", { action: "feature", itemId: "item-1", confirm: true }, "items.feature"],
  ["editorial-item.mjs", { action: "readiness", itemId: "item-1" }, "items.editorialReadiness.retrieve"],
  ["editorial-item.mjs", { action: "versions-list", itemId: "item-1" }, "items.versions.list"],
  ["editorial-item.mjs", { action: "version-create", itemId: "item-1", item: { title: "T2" } }, "items.versions.create"],
  ["editorial-item.mjs", { action: "media-list", itemId: "item-1" }, "items.media.list"],
  ["editorial-item.mjs", { action: "media-attach", itemId: "item-1", media: { kind: "image", source: "external_url", url: "https://example.com/a.png", altText: "A" } }, "items.media.create"],
  ["editorial-item.mjs", { action: "media-delete", itemId: "item-1", mediaId: "media-1", confirm: true }, "items.media.delete"],
  ["editorial-item.mjs", { action: "metrics-list" }, "items.metrics.list"],
  ["editorial-item.mjs", { action: "metrics-retrieve", itemId: "item-1" }, "items.metrics.retrieve"],
  ["editorial-item.mjs", { action: "metrics-rebuild", body: {} }, "items.metrics.rebuild"],
  ["editorial-taxonomy.mjs", { resource: "categories", action: "list" }, "categories.management.list"],
  ["editorial-taxonomy.mjs", { resource: "categories", action: "create", body: { title: "World" } }, "categories.create"],
  ["editorial-taxonomy.mjs", { resource: "categories", action: "update", id: "cat-1", body: { title: "World 2" } }, "categories.update"],
  ["editorial-taxonomy.mjs", { resource: "categories", action: "delete", id: "cat-1", confirm: true }, "categories.delete"],
  ["editorial-taxonomy.mjs", { resource: "sources", action: "list" }, "sources.management.list"],
  ["editorial-taxonomy.mjs", { resource: "sources", action: "create", body: { title: "Wire" } }, "sources.create"],
  ["editorial-taxonomy.mjs", { resource: "sources", action: "update", id: "source-1", body: { title: "Wire 2" } }, "sources.update"],
  ["editorial-taxonomy.mjs", { resource: "sources", action: "delete", id: "source-1", confirm: true }, "sources.delete"],
  ["editorial-taxonomy.mjs", { resource: "authors", action: "list" }, "authors.management.list"],
  ["editorial-taxonomy.mjs", { resource: "authors", action: "create", body: { displayName: "Ann" } }, "authors.create"],
  ["editorial-taxonomy.mjs", { resource: "authors", action: "update", id: "author-1", body: { displayName: "Ann 2" } }, "authors.update"],
  ["editorial-taxonomy.mjs", { resource: "authors", action: "delete", id: "author-1", confirm: true }, "authors.delete"],
  ["editorial-taxonomy.mjs", { resource: "channels", action: "list" }, "channels.management.list"],
  ["editorial-taxonomy.mjs", { resource: "channels", action: "create", body: { title: "Home", type: "editorial" } }, "channels.create"],
  ["editorial-taxonomy.mjs", { resource: "channels", action: "update", id: "channel-1", body: { title: "Home 2" } }, "channels.update"],
  ["editorial-taxonomy.mjs", { resource: "channels", action: "delete", id: "channel-1", confirm: true }, "channels.delete"],
  ["editorial-taxonomy.mjs", { resource: "topics", action: "list" }, "topics.management.list"],
  ["editorial-taxonomy.mjs", { resource: "topics", action: "create", body: { title: "Tech" } }, "topics.create"],
  ["editorial-taxonomy.mjs", { resource: "topics", action: "update", id: "topic-1", body: { title: "Tech 2" } }, "topics.update"],
  ["editorial-taxonomy.mjs", { resource: "topics", action: "delete", id: "topic-1", confirm: true }, "topics.delete"],
  ["editorial-trust.mjs", { resource: "moderationCases", action: "list" }, "moderation.cases.list"],
  ["editorial-trust.mjs", { resource: "moderationCases", action: "retrieve", id: "case-1" }, "moderation.cases.retrieve"],
  ["editorial-trust.mjs", { resource: "moderationCases", action: "update", id: "case-1", body: { status: "resolved" }, confirm: true }, "moderation.cases.update"],
  ["editorial-trust.mjs", { resource: "commentModeration", action: "list" }, "comments.moderation.list"],
  ["editorial-trust.mjs", { resource: "commentModeration", action: "update", id: "comment-1", body: { status: "hidden" }, confirm: true }, "comments.moderation.update"],
  ["editorial-trust.mjs", { resource: "reports", action: "list" }, "reports.management.list"],
  ["editorial-trust.mjs", { resource: "reports", action: "update", id: "report-1", body: { status: "resolved" }, confirm: true }, "reports.update"],
  ["editorial-trust.mjs", { resource: "sourceTrust", action: "list" }, "trust.sources.management.list"],
  ["editorial-trust.mjs", { resource: "sourceTrust", action: "upsert", confirm: true, body: { sourceId: "source-1", trustScore: 80, trustTier: "verified", credibilityStatus: "verified", correctionCount: 0, reviewedAt: "2026-01-01T00:00:00Z" } }, "trust.sources.update"],
  ["editorial-trust.mjs", { resource: "itemTrust", action: "retrieve", itemId: "item-1" }, "trust.items.retrieve"],
  ["editorial-trust.mjs", { resource: "itemTrust", action: "upsert", itemId: "item-1", confirm: true, body: { trustScore: 80, correctionCount: 0, riskLevel: "low", computedAt: "2026-01-01T00:00:00Z" } }, "trust.items.update"],
  ["editorial-trust.mjs", { resource: "factChecks", action: "list" }, "factChecks.management.list"],
  ["editorial-trust.mjs", { resource: "factChecks", action: "create", confirm: true, body: { claim: "A", verdict: "mixed", summary: "S" } }, "factChecks.create"],
  ["editorial-trust.mjs", { resource: "factChecks", action: "publish", id: "fact-1", confirm: true }, "factChecks.publish"],
  ["editorial-trust.mjs", { resource: "factChecks", action: "archive", id: "fact-1", confirm: true }, "factChecks.archive"],
  ["editorial-trust.mjs", { resource: "corrections", action: "list" }, "corrections.management.list"],
  ["editorial-trust.mjs", { resource: "corrections", action: "create", confirm: true, body: { itemId: "item-1", correctionType: "correction", title: "Fix", body: "B" } }, "corrections.create"],
  ["editorial-trust.mjs", { resource: "corrections", action: "publish", id: "corr-1", confirm: true }, "corrections.publish"],
  ["editorial-trust.mjs", { resource: "corrections", action: "archive", id: "corr-1", confirm: true }, "corrections.archive"],
  ["editorial-distribution.mjs", { resource: "alerts", action: "list" }, "alerts.breaking.management.list"],
  ["editorial-distribution.mjs", { resource: "alerts", action: "create", body: { title: "Breaking", summary: "S", severity: "breaking", audienceType: "all", priority: 1 } }, "alerts.breaking.create"],
  ["editorial-distribution.mjs", { resource: "alerts", action: "update", id: "alert-1", body: { title: "Breaking", summary: "S", severity: "breaking", audienceType: "all", priority: 1 } }, "alerts.breaking.update"],
  ["editorial-distribution.mjs", { resource: "alerts", action: "publish", id: "alert-1", confirm: true }, "alerts.breaking.publish"],
  ["editorial-distribution.mjs", { resource: "alerts", action: "cancel", id: "alert-1", confirm: true }, "alerts.breaking.cancel"],
  ["editorial-distribution.mjs", { resource: "digests", action: "list" }, "digests.management.list"],
  ["editorial-distribution.mjs", { resource: "digests", action: "create", body: { digestKey: "daily-1", title: "Daily", digestType: "daily" } }, "digests.create"],
  ["editorial-distribution.mjs", { resource: "digests", action: "attach-item", id: "digest-1", body: { itemId: "item-1", rank: 1 } }, "digests.items.create"],
  ["editorial-distribution.mjs", { resource: "digests", action: "publish", id: "digest-1", confirm: true }, "digests.publish"],
  ["editorial-distribution.mjs", { resource: "liveEvents", action: "list" }, "live.events.management.list"],
  ["editorial-distribution.mjs", { resource: "liveEvents", action: "create", body: { slug: "live-1", title: "Live", summary: "S", eventType: "developing_story", priority: 1 } }, "live.events.create"],
  ["editorial-distribution.mjs", { resource: "liveEvents", action: "update", id: "event-1", body: { slug: "live-1", title: "Live", summary: "S", eventType: "developing_story", priority: 1 } }, "live.events.update"],
  ["editorial-distribution.mjs", { resource: "liveEvents", action: "publish", id: "event-1", confirm: true }, "live.events.publish"],
  ["editorial-distribution.mjs", { resource: "liveEvents", action: "close", id: "event-1", confirm: true }, "live.events.close"],
  ["editorial-distribution.mjs", { resource: "liveUpdates", action: "create", eventId: "event-1", body: { body: "Update", updateType: "text", importance: 1 } }, "live.updates.create"],
  ["editorial-distribution.mjs", { resource: "liveUpdates", action: "update", eventId: "event-1", updateId: "update-1", body: { body: "Update", updateType: "text", importance: 1 } }, "live.updates.update"],
  ["editorial-distribution.mjs", { resource: "liveUpdates", action: "publish", eventId: "event-1", updateId: "update-1", confirm: true }, "live.updates.publish"],
  ["editorial-distribution.mjs", { resource: "liveItems", action: "attach", eventId: "event-1", body: { itemId: "item-1", relationType: "related", rank: 1 } }, "live.items.create"],
  ["editorial-operations.mjs", { resource: "feedCandidates", action: "list" }, "feed.candidates.list"],
  ["editorial-operations.mjs", { resource: "feedCandidates", action: "upsert", body: { streamKey: "home", itemId: "item-1", score: 10, reasonCode: "fresh", generatedAt: "2026-01-02T00:00:00Z" } }, "feed.candidates.update"],
  ["editorial-operations.mjs", { resource: "feedCandidates", action: "delete", id: "candidate-1", confirm: true }, "feed.candidates.delete"],
  ["editorial-operations.mjs", { resource: "interests", action: "list" }, "interests.management.list"],
  ["editorial-operations.mjs", { resource: "interests", action: "rebuild", confirm: true, body: {} }, "interests.rebuild"],
  ["editorial-operations.mjs", { resource: "interests", action: "delete", id: "interest-1", confirm: true }, "interests.delete"],
  ["editorial-operations.mjs", { resource: "searchSuggestions", action: "list" }, "search.suggestions.management.list"],
  ["editorial-operations.mjs", { resource: "searchSuggestions", action: "upsert", body: { normalizedQuery: "alpha", displayQuery: "Alpha", suggestionType: "hot", rank: 1, score: 10, computedAt: "2026-01-02T00:00:00Z" } }, "search.suggestions.update"],
  ["editorial-operations.mjs", { resource: "searchSuggestions", action: "delete", id: "suggestion-1", confirm: true }, "search.suggestions.delete"],
  ["editorial-operations.mjs", { resource: "searchEvents", action: "list" }, "search.events.list"],
  ["editorial-operations.mjs", { resource: "searchProjections", action: "rebuild", confirm: true }, "search.projections.rebuild"],
  ["editorial-operations.mjs", { resource: "experiments", action: "list" }, "experiments.management.list"],
  ["editorial-operations.mjs", { resource: "experiments", action: "create", body: {} }, "experiments.create"],
  ["editorial-operations.mjs", { resource: "experiments", action: "update", id: "exp-1", body: {} }, "experiments.update"],
  ["editorial-operations.mjs", { resource: "experiments", action: "archive", id: "exp-1", confirm: true }, "experiments.archive"],
  ["editorial-operations.mjs", { resource: "trendingMetrics", action: "list" }, "trending.metrics.list"],
  ["editorial-operations.mjs", { resource: "trendingMetrics", action: "upsert", body: {} }, "trending.metrics.update"],
  ["editorial-operations.mjs", { resource: "notificationSubscriptions", action: "list" }, "notification.subscriptions.management.list"],
  ["editorial-operations.mjs", { resource: "notificationSubscriptions", action: "delete", id: "sub-1", confirm: true }, "notification.subscriptions.delete"],
];

test("every materialized editorial operation is reachable on the backend surface", () => {
  const harness = createHarness();
  try {
    for (const [script, input, expected] of EDITORIAL_COVERAGE) {
      const response = output(run(harness, script, input));
      assert.equal(response.status, "ok", `${script} ${JSON.stringify(input)} -> ${JSON.stringify(response)}`);
      assert.equal(response.result.operationId, expected, `${script} ${JSON.stringify(input)}`);
    }
    assert.equal(EDITORIAL_COVERAGE.length, 93);
    const requests = captured(harness);
    assert.equal(requests.length >= 93, true);
    const wrong = requests.filter((request) => request.target.sdk !== BACKEND_SDK || request.target.surface !== "backend");
    assert.equal(wrong.length, 0, JSON.stringify(wrong.slice(0, 3)));
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

const READER_COVERAGE = [
  ["discover.mjs", { mode: "search", q: "alpha" }, "search.list"],
  ["discover.mjs", { mode: "suggestions", q: "a" }, "search.suggestions.list"],
  ["discover.mjs", { mode: "list" }, "items.list"],
  ["discover.mjs", { mode: "trending" }, "trending.list"],
  ["discover.mjs", { mode: "feed" }, "feed.personalized.list"],
  ["discover.mjs", { mode: "channel", channelId: "ch1" }, "channels.feed.list"],
  ["discover.mjs", { mode: "topic", topicId: "t1" }, "topics.items.list"],
  ["discover.mjs", { mode: "related", itemId: "n1" }, "items.related.list"],
  ["discover.mjs", { mode: "overview" }, "overview.retrieve"],
  ["discover.mjs", { mode: "categories" }, "categories.list"],
  ["discover.mjs", { mode: "channels" }, "channels.list"],
  ["discover.mjs", { mode: "topics" }, "topics.list"],
  ["discover.mjs", { mode: "digests" }, "digests.list"],
  ["discover.mjs", { mode: "alerts" }, "alerts.breaking.list"],
  ["discover.mjs", { mode: "factChecks" }, "factChecks.list"],
  ["discover.mjs", { mode: "corrections" }, "corrections.list"],
  ["discover.mjs", { mode: "liveEvents" }, "live.events.list"],
  ["discover.mjs", { mode: "liveEvent", eventId: "e1" }, "live.events.retrieve"],
  ["discover.mjs", { mode: "liveUpdates", eventId: "e1" }, "live.updates.list"],
  ["discover.mjs", { mode: "trust", itemId: "n1" }, "trust.item.retrieve"],
  ["discover.mjs", { mode: "item", itemId: "n1" }, "items.retrieve"],
  ["discover.mjs", { mode: "itemBySlug", slug: "alpha" }, "items.bySlug.retrieve"],
  ["personalize.mjs", { mode: "favorites", action: "list" }, "favorites.list"],
  ["personalize.mjs", { mode: "favorites", action: "add", itemId: "n1" }, "favorites.create"],
  ["personalize.mjs", { mode: "favorites", action: "remove", itemId: "n1" }, "favorites.delete"],
  ["personalize.mjs", { mode: "follows", action: "list" }, "follows.list"],
  ["personalize.mjs", { mode: "follows", action: "add", targetType: "topic", targetId: "t1" }, "follows.create"],
  ["personalize.mjs", { mode: "follows", action: "remove", followId: "follow-1" }, "follows.delete"],
  ["personalize.mjs", { mode: "interests", action: "list" }, "interests.list"],
  ["personalize.mjs", { mode: "interests", action: "upsert", targetType: "tag", targetId: "tech", affinityScore: 0.8, confidence: 0.9, source: "explicit" }, "interests.update"],
  ["personalize.mjs", { mode: "notifications", action: "list" }, "notification.subscriptions.list"],
  ["personalize.mjs", { mode: "notifications", action: "upsert", targetType: "topic", targetId: "t1", channel: "in_app", frequency: "daily" }, "notification.subscriptions.update"],
  ["personalize.mjs", { mode: "notifications", action: "delete", subscriptionId: "sub-1" }, "notification.subscriptions.delete"],
  ["personalize.mjs", { mode: "history", action: "list" }, "history.list"],
  ["engage.mjs", { mode: "comments", action: "list", itemId: "n1" }, "comments.list"],
  ["engage.mjs", { mode: "comments", action: "create", itemId: "n1", body: "Nice", confirm: true }, "comments.create"],
  ["engage.mjs", { mode: "reaction", itemId: "n1", reactionType: "like", confirm: true }, "reactions.update"],
  ["engage.mjs", { mode: "report", targetType: "item", targetId: "n1", reason: "spam", confirm: true }, "reports.create"],
  ["engage.mjs", { mode: "feedback", targetType: "item", targetId: "n1", feedbackType: "not_interested", confirm: true }, "feedback.create"],
  ["engage.mjs", { mode: "event", itemId: "n1", eventType: "click", occurredAt: "2026-01-02T00:00:00Z" }, "events.create"],
];

test("every materialized news app operation is reachable on the app surface", () => {
  const harness = createHarness();
  try {
    for (const [script, input, expected] of READER_COVERAGE) {
      const response = output(run(harness, script, input));
      assert.equal(response.status, "ok", `${script} ${JSON.stringify(input)} -> ${JSON.stringify(response)}`);
      assert.equal(response.result.operationId, expected, `${script} ${JSON.stringify(input)}`);
    }
    assert.equal(READER_COVERAGE.length, 40);
    const requests = captured(harness);
    assert.equal(requests.every((request) => request.target.sdk === NEWS_SDK && request.target.surface === "app"), true);
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("ingest skips titles that already exist in the newsroom when duplicate checking is enabled", () => {
  const harness = createHarness();
  try {
    const response = output(run(harness, "ingest.mjs", { items: [{ title: "Alpha", body: "Body" }] }));
    assert.equal(response.status, "ok");
    assert.equal(response.result.created, 0);
    assert.equal(response.result.skippedExisting, 1);
    assert.equal(response.result.results[0].status, "duplicate");
    assert.equal(response.result.results[0].itemId, "n1");
    const requests = captured(harness);
    assert.deepEqual(requests.map((request) => request.target.operationId), ["items.management.list"]);
    const withoutCheck = output(run(harness, "ingest.mjs", { checkDuplicates: false, items: [{ title: "Alpha", body: "Body" }] }));
    assert.equal(withoutCheck.status, "ok");
    assert.equal(withoutCheck.result.created, 1);
    const differentDate = output(run(harness, "ingest.mjs", { items: [{ title: "Alpha", body: "Body", publishedAt: "2026-02-01T00:00:00Z" }] }));
    assert.equal(differentDate.status, "ok");
    assert.equal(differentDate.result.created, 1);
    assert.equal(differentDate.result.skippedExisting, 0);
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("collect applies the limit after deduplication and date filtering", () => {
  const harness = createHarness();
  try {
    const response = output(run(harness, "collect.mjs", {
      source: "external",
      persist: "none",
      limit: 2,
      items: [
        article("Same", "same"),
        article("Same again", "same"),
        article("Unique", "unique"),
      ],
    }));
    assert.equal(response.status, "ok");
    assert.equal(response.result.items.length, 2);
    assert.deepEqual(response.result.items.map((item) => item.title), ["Same", "Unique"]);
    assert.equal(response.result.duplicatesSkipped, 1);
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("preflight follows all knowledge-space pages before selecting the news space", () => {
  const harness = createHarness({ mode: "spaces-paginate" });
  try {
    const response = output(run(harness, "check.mjs", { includeKnowledgeBase: true }));
    assert.equal(response.status, "ok");
    assert.equal(response.result.knowledgeBase.spacesFound, 2);
    assert.equal(response.result.knowledgeBase.newsSpace.spaceId, "20");
    const requests = captured(harness);
    assert.deepEqual(requests.map((request) => request.target.operationId), ["overview.retrieve", "spaces.list", "spaces.list"]);
    assert.equal(requests[2].input.query.cursor, "s2");
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});

test("editorial item derives a summary and validates media accessibility and URLs", () => {
  const harness = createHarness();
  try {
    const created = output(run(harness, "editorial-item.mjs", { action: "create", item: { title: "No summary", body: "Body text" } }));
    assert.equal(created.status, "ok");
    const createRequest = captured(harness)[0];
    assert.equal(createRequest.input.body.summary, "Body text");
    const noAlt = output(run(harness, "editorial-item.mjs", { action: "media-attach", itemId: "item-1", media: { kind: "image", source: "external_url", url: "https://example.com/a.png" } }));
    assert.equal(noAlt.status, "invalid-input");
    assert.equal(noAlt.error.code, "news.media_alt_text_required");
    const badUrl = output(run(harness, "editorial-item.mjs", { action: "media-attach", itemId: "item-1", media: { kind: "image", source: "external_url", url: "ftp://example.com/a.png", altText: "A" } }));
    assert.equal(badUrl.status, "invalid-input");
    assert.equal(badUrl.error.code, "news.invalid_url");
    assert.equal(captured(harness).length, 1);
  } finally {
    rmSync(harness.root, { recursive: true, force: true });
  }
});
