#!/usr/bin/env node
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const baseline = readFileSync(path.join(ROOT, 'database/ddl/baseline/postgres/0001_news_baseline.sql'), 'utf8');
const up = readFileSync(path.join(ROOT, 'database/migrations/postgres/0002_news_reference_indexes.up.sql'), 'utf8');
const down = readFileSync(path.join(ROOT, 'database/migrations/postgres/0002_news_reference_indexes.down.sql'), 'utf8');
const expected = ["idx_news_item_category_id","idx_news_publication_event_item_id","idx_news_read_state_item_id","idx_news_item_version_item_id","idx_news_item_media_item_id","idx_news_item_media_media_id","idx_news_item_topic_topic_id","idx_news_channel_item_channel_id","idx_news_channel_item_item_id","idx_news_experiment_assignment_experiment_id","idx_news_comment_item_id","idx_news_comment_moderation_comment_id","idx_news_reaction_item_id","idx_news_favorite_item_id","idx_news_digest_item_digest_id","idx_news_live_update_live_event_id","idx_news_live_event_item_live_event_id","idx_news_legal_hold_tenant_scope","idx_news_entity_link_item_id","idx_news_entity_link_entity_id","idx_news_entity_feed_entity_id","idx_news_event_link_item_id","idx_news_event_link_entity_id"];
for (const name of expected) {
  assert.ok(name.length <= 63, `index name too long: ${name}`);
  assert.ok(baseline.includes(`CREATE INDEX IF NOT EXISTS ${name}`), `baseline missing ${name}`);
  assert.ok(up.includes(`CREATE INDEX CONCURRENTLY IF NOT EXISTS ${name}`), `up missing ${name}`);
  assert.ok(down.includes(`DROP INDEX CONCURRENTLY IF EXISTS ${name}`), `down missing ${name}`);
}
process.stdout.write('0002_news_reference_indexes-indexes.contract.test.mjs passed (' + expected.length + ' indexes)\n');
