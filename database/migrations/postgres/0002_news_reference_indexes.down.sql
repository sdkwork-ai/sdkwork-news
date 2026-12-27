-- sdkwork:migration
-- id: 0002_news_reference_indexes
-- engine: postgres
-- module: news
-- purpose: Revert the reference/tenant supporting indexes.
-- reversible: true
-- rollback: down-migration
-- transactional: false
-- lock: share-update-exclusive (DROP INDEX CONCURRENTLY does not block reads/writes)
-- lock_timeout: 5s
-- statement_timeout: 60min

SET lock_timeout = '5s';
SET statement_timeout = '60min';

DROP INDEX CONCURRENTLY IF EXISTS idx_news_item_category_id;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_publication_event_item_id;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_read_state_item_id;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_item_version_item_id;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_item_media_item_id;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_item_media_media_id;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_item_topic_topic_id;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_channel_item_channel_id;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_channel_item_item_id;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_experiment_assignment_experiment_id;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_comment_item_id;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_comment_moderation_comment_id;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_reaction_item_id;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_favorite_item_id;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_digest_item_digest_id;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_live_update_live_event_id;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_live_event_item_live_event_id;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_legal_hold_tenant_scope;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_entity_link_item_id;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_entity_link_entity_id;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_entity_feed_entity_id;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_event_link_item_id;
DROP INDEX CONCURRENTLY IF EXISTS idx_news_event_link_entity_id;
