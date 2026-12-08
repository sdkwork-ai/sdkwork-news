export {
  NEWS_SAVED_STORAGE_KEY,
  readNewsFavoriteIds,
  setNewsFavorite,
  withNewsFavorite,
  type NewsFavoriteDeps,
  type NewsFavoriteRemote,
} from "./favorites.js";
export { DEMO_ARTICLES, DEMO_CHANNELS } from "./demo-data.js";
export { createDemoNewsMiniProgramService } from "./services/demo-news-service.js";
export {
  resolveCategoryLabel,
  toArticleView,
  toFeedCardData,
  toFeedCardView,
  toRankingRows,
  type NewsArticleView,
  type NewsFeedCardData,
  type NewsFeedCardOptions,
  type NewsFeedCardView,
  type NewsRankingRow,
} from "./view-models.js";
