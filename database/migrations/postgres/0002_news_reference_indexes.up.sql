-- sdkwork:migration
-- id: 0002_news_reference_indexes
-- engine: postgres
-- module: news
-- purpose: Add leading supporting indexes for reference/foreign-key columns
--   and tenant-leading indexes for tenant-scoped tables without one
--   (DATABASE_SPEC.md sections 10.1 and 10.2, DB180).
-- reversible: true
-- rollback: down-migration
-- transactional: false
-- lock: share-update-exclusive (concurrent builds; does not block reads/writes)
-- lock_timeout: 5s
-- statement_timeout: 60min
--
-- Run each statement outside a transaction (CREATE INDEX CONCURRENTLY is
-- rejected inside one). An interrupted build may leave an invalid index; drop
-- that exact invalid index and rerun.

SET lock_timeout = '5s';
SET statement_timeout = '60min';

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_item_category_id
    ON news_item (category_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_publication_event_item_id
    ON news_publication_event (item_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_read_state_item_id
    ON news_read_state (item_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_item_version_item_id
    ON news_item_version (item_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_item_media_item_id
    ON news_item_media (item_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_item_media_media_id
    ON news_item_media (media_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_item_topic_topic_id
    ON news_item_topic (topic_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_channel_item_channel_id
    ON news_channel_item (channel_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_channel_item_item_id
    ON news_channel_item (item_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_experiment_assignment_experiment_id
    ON news_experiment_assignment (experiment_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_comment_item_id
    ON news_comment (item_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_comment_moderation_comment_id
    ON news_comment_moderation (comment_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_reaction_item_id
    ON news_reaction (item_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_favorite_item_id
    ON news_favorite (item_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_digest_item_digest_id
    ON news_digest_item (digest_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_live_update_live_event_id
    ON news_live_update (live_event_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_live_event_item_live_event_id
    ON news_live_event_item (live_event_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_legal_hold_tenant_scope
    ON news_legal_hold (tenant_id, id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_entity_link_item_id
    ON news_entity_link (item_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_entity_link_entity_id
    ON news_entity_link (entity_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_entity_feed_entity_id
    ON news_entity_feed (entity_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_event_link_item_id
    ON news_event_link (item_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_news_event_link_entity_id
    ON news_event_link (entity_id);
