import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const appDocument = JSON.parse(readFileSync(
  "apis/app-api/content/news-app-api.openapi.json",
  "utf8",
));

const publicReads = [
  ["get", "/app/v3/api/news/categories"],
  ["get", "/app/v3/api/news/items"],
  ["get", "/app/v3/api/news/items/{itemId}"],
  ["get", "/app/v3/api/news/items/by_slug/{slug}"],
  ["get", "/app/v3/api/news/channels"],
  ["get", "/app/v3/api/news/channels/{channelId}/feed"],
  ["get", "/app/v3/api/news/items/{itemId}/related"],
  ["get", "/app/v3/api/news/trending"],
  ["get", "/app/v3/api/news/search"],
];

test("published news reads are public app-api operations", () => {
  for (const [method, path] of publicReads) {
    const operation = appDocument.paths[path]?.[method];
    assert.ok(operation, `missing ${method.toUpperCase()} ${path}`);
    assert.deepEqual(operation.security, []);
    assert.equal(operation["x-sdkwork-auth-mode"], "anonymous");
    assert.equal(operation["x-sdkwork-public"], true);
  }
});

test("account-bound news operations remain dual-token protected", () => {
  for (const [method, path] of [
    ["get", "/app/v3/api/news/feed/personalized"],
    ["get", "/app/v3/api/news/favorites"],
    ["post", "/app/v3/api/news/feedback"],
    ["post", "/app/v3/api/news/events"],
    ["post", "/app/v3/api/news/items/{itemId}/comments"],
  ]) {
    const operation = appDocument.paths[path]?.[method];
    assert.ok(operation, `missing ${method.toUpperCase()} ${path}`);
    assert.deepEqual(operation.security, [{ AuthToken: [], AccessToken: [] }]);
    assert.equal(operation["x-sdkwork-public"], false);
  }
});
