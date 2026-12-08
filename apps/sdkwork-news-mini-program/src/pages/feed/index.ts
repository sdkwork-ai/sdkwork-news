import type { NewsChannel } from "@sdkwork/news-mp-core";
import {
  formatMiniProgramToday,
  formatQueryLabel,
  formatSectionCount,
  formatSectionTitle,
  resolveNewsFailureStatus,
  type NewsLoadStatus,
} from "@sdkwork/news-mp-commons";
import {
  readNewsFavoriteIds,
  setNewsFavorite,
  toFeedCardData,
  toFeedCardView,
  toRankingRows,
  type NewsFeedCardData,
  type NewsFeedCardView,
  type NewsRankingRow,
} from "@sdkwork/news-mp-news";

import {
  applyNewsMiniProgramTheme,
  readCapsuleRightInset,
  releaseNewsMiniProgramTheme,
  syncNewsMiniProgramTabBar,
} from "../../bootstrap/chrome.js";
import { getNewsMiniProgramRuntime } from "../../bootstrap/runtime.js";

const TOPICS = ["AI Agent", "低空经济", "美联储", "供应链", "新能源"] as const;
const PAGE_SIZE = 20;
const FEED_TAB_INDEX = 0;

/** Baseline §3.4 fallback channel set used when the channel list fails. */
const FALLBACK_CHANNELS: readonly NewsChannel[] = [
  { id: "headlines", title: "要闻" },
  { id: "technology", title: "科技" },
  { id: "finance", title: "财经" },
  { id: "business", title: "商业" },
  { id: "world", title: "国际" },
  { id: "policy", title: "政策" },
];

type FeedStatus = NewsLoadStatus;

interface FeedPageData {
  accentClass: string;
  activeChannelId: string;
  appbarRight: number;
  cards: NewsFeedCardData[];
  channels: readonly NewsChannel[];
  countLabel: string;
  favoriteError: string;
  favoritePendingId: string;
  hasMore: boolean;
  hero?: NewsFeedCardData;
  loadingMore: boolean;
  moreError: string;
  nextCursor: string;
  query: string;
  queryLabel: string;
  ranking: readonly NewsRankingRow[];
  rankingError: string;
  savedIds: readonly string[];
  searchOpen: boolean;
  searchText: string;
  sectionTitle: string;
  showRanking: boolean;
  status: FeedStatus;
  statusBarHeight: number;
  stickyTop: number;
  themeClass: string;
  today: string;
  topics: string[];
}

interface FeedPageContext {
  data: FeedPageData;
  setData(data: Partial<FeedPageData>): void;
  getTabBar?(): { setData(data: Record<string, unknown>): void } | undefined;
}

interface WeixinEvent {
  currentTarget: { dataset: Record<string, string | undefined> };
}

interface WeixinInputEvent {
  detail: { value: string };
}

interface FeedPageConfig {
  data: FeedPageData;
  onLoad(this: FeedPageContext): void;
  onShow(this: FeedPageContext): void;
  onUnload(this: FeedPageContext): void;
  onReachBottom(this: FeedPageContext): void;
  onShareAppMessage(): { path: string; title: string };
  clearQuery(this: FeedPageContext): void;
  closeSearch(this: FeedPageContext): void;
  onSearchInput(this: FeedPageContext, event: WeixinInputEvent): void;
  openArticle(this: FeedPageContext, event: WeixinEvent): void;
  openSearch(this: FeedPageContext): void;
  openTopic(this: FeedPageContext, event: WeixinEvent): void;
  retry(this: FeedPageContext): void;
  selectChannel(this: FeedPageContext, event: WeixinEvent): void;
  selectRanking(this: FeedPageContext): void;
  selectRecommended(this: FeedPageContext): void;
  submitSearch(this: FeedPageContext): void;
  toggleFavorite(this: FeedPageContext, event: WeixinEvent): void;
}

Page<FeedPageConfig>({
  data: {
    accentClass: "nw-accent-blue",
    activeChannelId: "",
    appbarRight: 14,
    cards: [],
    channels: FALLBACK_CHANNELS,
    countLabel: "",
    favoriteError: "",
    favoritePendingId: "",
    hasMore: false,
    loadingMore: false,
    moreError: "",
    nextCursor: "",
    query: "",
    queryLabel: "",
    ranking: [],
    rankingError: "",
    savedIds: [],
    searchOpen: false,
    searchText: "",
    sectionTitle: "最新动态",
    showRanking: false,
    status: "loading",
    statusBarHeight: 24,
    stickyTop: 82,
    themeClass: "nw-theme-light",
    today: formatMiniProgramToday(),
    topics: [...TOPICS],
  },

  onLoad() {
    const runtime = getNewsMiniProgramRuntime();
    const statusBarHeight = runtime.host.statusBarHeight();
    this.setData({
      appbarRight: Math.max(14, readCapsuleRightInset()),
      statusBarHeight,
      stickyTop: statusBarHeight + 58,
      today: formatMiniProgramToday(),
    });
    void loadInitial(this);
  },

  onShow() {
    applyNewsMiniProgramTheme(this);
    syncNewsMiniProgramTabBar(this, FEED_TAB_INDEX);
    void refreshFavorites(this);
  },

  onUnload() {
    releaseNewsMiniProgramTheme(this);
  },

  onReachBottom() {
    if (
      this.data.status !== "ready"
      || this.data.showRanking
      || this.data.loadingMore
      || !this.data.hasMore
    ) {
      return;
    }
    void loadMore(this);
  },

  onShareAppMessage() {
    return {
      path: "/pages/feed/index",
      title: "SDKWork 头条 · 今日资讯",
    };
  },

  clearQuery() {
    this.setData({
      query: "",
      queryLabel: "",
      searchText: "",
      sectionTitle: formatSectionTitle({}),
    });
    void loadFeed(this, {});
  },

  closeSearch() {
    this.setData({ searchOpen: false });
  },

  onSearchInput(event) {
    this.setData({ searchText: event.detail.value });
  },

  openArticle(event) {
    const id = event.currentTarget.dataset.id;
    if (!id) {
      return;
    }
    void getNewsMiniProgramRuntime().host.navigateTo(
      `/subpackages/news/pages/article/index?id=${encodeURIComponent(id)}`,
    );
  },

  openSearch() {
    this.setData({ searchOpen: true });
  },

  openTopic(event) {
    const topic = event.currentTarget.dataset.topic;
    if (!topic) {
      return;
    }
    this.setData({ searchText: topic });
    applySearch(this, topic);
  },

  retry() {
    void loadInitial(this);
  },

  selectChannel(event) {
    const channelId = event.currentTarget.dataset.id ?? "";
    if (channelId === this.data.activeChannelId && !this.data.query) {
      return;
    }
    const channel = this.data.channels.find((item) => item.id === channelId);
    this.setData({
      activeChannelId: channelId,
      query: "",
      queryLabel: "",
      searchText: "",
      sectionTitle: formatSectionTitle({ channelTitle: channel?.title }),
      showRanking: false,
    });
    void loadFeed(this, { channelId });
  },

  selectRanking() {
    this.setData({ showRanking: true });
  },

  selectRecommended() {
    this.setData({
      activeChannelId: "",
      query: "",
      queryLabel: "",
      searchText: "",
      sectionTitle: formatSectionTitle({}),
      showRanking: false,
    });
    void loadFeed(this, {});
  },

  submitSearch() {
    applySearch(this, this.data.searchText);
  },

  toggleFavorite(event) {
    const id = event.currentTarget.dataset.id;
    if (!id || this.data.favoritePendingId) {
      return;
    }
    void toggleFavorite(this, id);
  },
});

/** Applies a search term: clears the channel, leaves the ranking view. */
function applySearch(page: FeedPageContext, value: string): void {
  const query = value.trim();
  page.setData({
    activeChannelId: "",
    query,
    queryLabel: query ? formatQueryLabel(query) : "",
    searchOpen: false,
    sectionTitle: formatSectionTitle({ query }),
    showRanking: false,
  });
  void loadFeed(page, { q: query });
}

async function loadInitial(page: FeedPageContext): Promise<void> {
  page.setData({ favoriteError: "", moreError: "", status: "loading" });
  const runtime = getNewsMiniProgramRuntime();
  try {
    const [channels, feed, trending, savedIds] = await Promise.all([
      runtime.service.listChannels(),
      runtime.service.listFeed({ pageSize: PAGE_SIZE }),
      runtime.service.listTrending().catch(() => undefined),
      readNewsFavoriteIds(runtime.host),
    ]);
    const availableChannels = channels.filter(
      (channel) => channel.id !== "recommended",
    );
    const views = feed.items.map(toFeedCardView);
    const heroView = pickHero(views);
    const cards = views.filter((view) => view.id !== heroView?.id);
    const ranking = resolveRanking(trending?.items.map(toFeedCardView), views);
    page.setData({
      cards: cards.map((view, index) =>
        toFeedCardData(view, {
          favorite: savedIds.includes(view.id),
          largeImage: !heroView && index === 0,
        })
      ),
      channels: availableChannels.length > 0 ? availableChannels : FALLBACK_CHANNELS,
      countLabel: formatSectionCount(views.length),
      hasMore: feed.hasMore,
      hero: heroView
        ? toFeedCardData(heroView, { favorite: savedIds.includes(heroView.id) })
        : undefined,
      ranking: ranking.rows,
      rankingError: ranking.error,
      nextCursor: feed.nextCursor ?? "",
      savedIds,
      sectionTitle: formatSectionTitle({}),
      status: views.length > 0 ? "ready" : "empty",
    });
  } catch (error) {
    page.setData({ status: resolveFailureStatus(error) });
  }
}

interface LoadFeedInput {
  readonly append?: boolean;
  readonly channelId?: string;
  readonly cursor?: string;
  readonly q?: string;
}

async function loadFeed(
  page: FeedPageContext,
  input: LoadFeedInput,
): Promise<void> {
  const runtime = getNewsMiniProgramRuntime();
  const append = input.append === true;
  if (append) {
    page.setData({ loadingMore: true, moreError: "" });
  } else {
    page.setData({ favoriteError: "", moreError: "", status: "loading" });
  }
  try {
    const feed = await runtime.service.listFeed({
      pageSize: PAGE_SIZE,
      ...(input.channelId ? { channelId: input.channelId } : {}),
      ...(input.cursor ? { cursor: input.cursor } : {}),
      ...(input.q ? { q: input.q } : {}),
    });
    const views = feed.items.map(toFeedCardView);
    const savedIds = page.data.savedIds;
    if (append) {
      const seen = new Set(page.data.cards.map((card) => card.id));
      const cards = [
        ...page.data.cards,
        ...views
          .filter((view) => !seen.has(view.id))
          .map((view) => toFeedCardData(view, { favorite: savedIds.includes(view.id) })),
      ];
      page.setData({
        cards,
        countLabel: formatSectionCount(cards.length + (page.data.hero ? 1 : 0)),
        hasMore: feed.hasMore,
        loadingMore: false,
        nextCursor: feed.nextCursor ?? "",
      });
      return;
    }
    const heroView = pickHero(views);
    const cards = views.filter((view) => view.id !== heroView?.id);
    page.setData({
      cards: cards.map((view, index) =>
        toFeedCardData(view, {
          favorite: savedIds.includes(view.id),
          largeImage: !heroView && index === 0,
        })
      ),
      countLabel: formatSectionCount(views.length),
      hasMore: feed.hasMore,
      hero: heroView
        ? toFeedCardData(heroView, { favorite: savedIds.includes(heroView.id) })
        : undefined,
      nextCursor: feed.nextCursor ?? "",
      status: views.length > 0 ? "ready" : "empty",
    });
  } catch (error) {
    if (append) {
      page.setData({ loadingMore: false, moreError: "更多新闻加载失败，请重试" });
      return;
    }
    page.setData({ status: resolveFailureStatus(error) });
  }
}

async function loadMore(page: FeedPageContext): Promise<void> {
  if (!page.data.nextCursor) {
    return;
  }
  await loadFeed(page, {
    append: true,
    cursor: page.data.nextCursor,
    ...(page.data.activeChannelId ? { channelId: page.data.activeChannelId } : {}),
    ...(page.data.query ? { q: page.data.query } : {}),
  });
}

async function toggleFavorite(
  page: FeedPageContext,
  articleId: string,
): Promise<void> {
  const runtime = getNewsMiniProgramRuntime();
  const current = page.data.savedIds.includes(articleId);
  const next = !current;
  page.setData({
    favoriteError: "",
    favoritePendingId: articleId,
    ...withFavoriteFlag(page.data, articleId, current, true),
  });
  try {
    const savedIds = await setNewsFavorite(
      { host: runtime.host, remote: runtime.comments },
      articleId,
      next,
    );
    page.setData({
      ...withFavoriteFlag(page.data, articleId, next, false),
      favoritePendingId: "",
      savedIds,
    });
  } catch {
    page.setData({
      ...withFavoriteFlag(page.data, articleId, current, false),
      favoriteError: next ? "收藏失败，请重试" : "取消收藏失败，请重试",
      favoritePendingId: "",
    });
  }
}

/** Re-applies saved state after a detail page changed a favourite. */
async function refreshFavorites(page: FeedPageContext): Promise<void> {
  const savedIds = await readNewsFavoriteIds(getNewsMiniProgramRuntime().host);
  const flag = (card: NewsFeedCardData): NewsFeedCardData =>
    card.favorite === savedIds.includes(card.id)
      ? card
      : { ...card, favorite: savedIds.includes(card.id) };
  page.setData({
    cards: page.data.cards.map(flag),
    savedIds,
    ...(page.data.hero ? { hero: flag(page.data.hero) } : {}),
  });
}

/** Rebuilds the card/hero payload for one article's favourite flags. */
function withFavoriteFlag(
  data: FeedPageData,
  articleId: string,
  favorite: boolean,
  pending: boolean,
): Partial<FeedPageData> {
  const patch = (card: NewsFeedCardData): NewsFeedCardData =>
    card.id === articleId
      ? { ...card, favorite, favoritePending: pending }
      : card;
  return {
    cards: data.cards.map(patch),
    ...(data.hero ? { hero: patch(data.hero) } : {}),
  };
}

function pickHero(
  views: readonly NewsFeedCardView[],
): NewsFeedCardView | undefined {
  if (views.length <= 1) {
    return undefined;
  }
  return views.find((view) => view.featured) ?? views[0];
}

function resolveRanking(
  trending: readonly NewsFeedCardView[] | undefined,
  fallback: readonly NewsFeedCardView[],
): { error: string; rows: readonly NewsRankingRow[] } {
  if (trending && trending.length > 0) {
    return { error: "", rows: toRankingRows(trending) };
  }
  return {
    error: trending ? "" : "实时热榜暂不可用",
    rows: toRankingRows(fallback),
  };
}

function resolveFailureStatus(error: unknown): FeedStatus {
  return resolveNewsFailureStatus(error);
}
