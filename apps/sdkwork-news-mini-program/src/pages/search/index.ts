import {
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
  type NewsFeedCardData,
} from "@sdkwork/news-mp-news";

import {
  applyNewsMiniProgramTheme,
  readCapsuleRightInset,
  releaseNewsMiniProgramTheme,
} from "../../bootstrap/chrome.js";
import { getNewsMiniProgramRuntime } from "../../bootstrap/runtime.js";

const SUGGESTIONS = ["AI Agent", "低空经济", "美联储", "供应链", "新能源"] as const;
const PAGE_SIZE = 20;

interface SearchPageData {
  accentClass: string;
  appbarRight: number;
  countLabel: string;
  favoriteError: string;
  favoritePendingId: string;
  inputValue: string;
  query: string;
  queryLabel: string;
  results: NewsFeedCardData[];
  savedIds: readonly string[];
  searched: boolean;
  sectionTitle: string;
  status: NewsLoadStatus;
  statusBarHeight: number;
  suggestions: readonly string[];
  themeClass: string;
}

interface SearchPageContext {
  data: SearchPageData;
  setData(data: Partial<SearchPageData>): void;
  clear(this: SearchPageContext): void;
}

interface WeixinEvent {
  currentTarget: { dataset: Record<string, string | undefined> };
}

interface WeixinInputEvent {
  detail: { value: string };
}

interface SearchPageConfig {
  data: SearchPageData;
  onLoad(this: SearchPageContext, options: Record<string, string | undefined>): void;
  onShow(this: SearchPageContext): void;
  onUnload(this: SearchPageContext): void;
  clear(this: SearchPageContext): void;
  goBack(this: SearchPageContext): void;
  onInput(this: SearchPageContext, event: WeixinInputEvent): void;
  openArticle(this: SearchPageContext, event: WeixinEvent): void;
  pickSuggestion(this: SearchPageContext, event: WeixinEvent): void;
  retry(this: SearchPageContext): void;
  submit(this: SearchPageContext): void;
  toggleFavorite(this: SearchPageContext, event: WeixinEvent): void;
}

Page<SearchPageConfig>({
  data: {
    accentClass: "nw-accent-blue",
    appbarRight: 14,
    countLabel: "",
    favoriteError: "",
    favoritePendingId: "",
    inputValue: "",
    query: "",
    queryLabel: "",
    results: [],
    savedIds: [],
    searched: false,
    sectionTitle: "",
    status: "loading",
    statusBarHeight: 24,
    suggestions: [...SUGGESTIONS],
    themeClass: "nw-theme-light",
  },

  onLoad(options) {
    const runtime = getNewsMiniProgramRuntime();
    this.setData({
      appbarRight: Math.max(14, readCapsuleRightInset()),
      statusBarHeight: runtime.host.statusBarHeight(),
    });
    const query = (options.q ?? "").trim();
    if (query) {
      this.setData({ inputValue: query, searched: true });
      void runSearch(this, query);
      return;
    }
    this.setData({ status: "empty" });
  },

  onShow() {
    applyNewsMiniProgramTheme(this);
  },

  onUnload() {
    releaseNewsMiniProgramTheme(this);
  },

  clear() {
    this.setData({
      countLabel: "",
      favoriteError: "",
      inputValue: "",
      query: "",
      queryLabel: "",
      results: [],
      searched: false,
      sectionTitle: "",
      status: "loading",
    });
  },

  goBack() {
    const runtime = getNewsMiniProgramRuntime();
    void runtime.host.navigateBack().catch(() => {
      void runtime.host.switchTab("/pages/feed/index");
    });
  },

  onInput(event) {
    this.setData({ inputValue: event.detail.value });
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

  pickSuggestion(event) {
    const value = event.currentTarget.dataset.value;
    if (!value) {
      return;
    }
    this.setData({ inputValue: value });
    void runSearch(this, value);
  },

  retry() {
    if (this.data.query) {
      void runSearch(this, this.data.query);
    }
  },

  submit() {
    const query = this.data.inputValue.trim();
    if (!query) {
      this.clear();
      return;
    }
    void runSearch(this, query);
  },

  toggleFavorite(event) {
    const id = event.currentTarget.dataset.id;
    if (!id || this.data.favoritePendingId) {
      return;
    }
    void toggleFavorite(this, id);
  },
});

async function runSearch(page: SearchPageContext, value: string): Promise<void> {
  const query = value.trim();
  page.setData({
    favoriteError: "",
    query,
    queryLabel: formatQueryLabel(query),
    searched: true,
    sectionTitle: formatSectionTitle({ query }),
    status: "loading",
  });
  try {
    const runtime = getNewsMiniProgramRuntime();
    const [result, savedIds] = await Promise.all([
      runtime.service.listFeed({ pageSize: PAGE_SIZE, q: query }),
      readNewsFavoriteIds(runtime.host),
    ]);
    const views = result.items.map(toFeedCardView);
    page.setData({
      countLabel: formatSectionCount(views.length),
      results: views.map((view, index) =>
        toFeedCardData(view, {
          favorite: savedIds.includes(view.id),
          largeImage: index === 0,
        })
      ),
      savedIds,
      status: views.length > 0 ? "ready" : "empty",
    });
  } catch (error) {
    page.setData({ countLabel: "", status: resolveNewsFailureStatus(error) });
  }
}

async function toggleFavorite(
  page: SearchPageContext,
  articleId: string,
): Promise<void> {
  const runtime = getNewsMiniProgramRuntime();
  const current = page.data.savedIds.includes(articleId);
  const next = !current;
  const patch = (result: NewsFeedCardData): NewsFeedCardData =>
    result.id === articleId
      ? { ...result, favorite: next, favoritePending: true }
      : result;
  page.setData({
    favoriteError: "",
    favoritePendingId: articleId,
    results: page.data.results.map(patch),
  });
  try {
    const savedIds = await setNewsFavorite(
      { host: runtime.host, remote: runtime.comments },
      articleId,
      next,
    );
    page.setData({
      favoritePendingId: "",
      results: page.data.results.map((result) =>
        result.id === articleId
          ? { ...result, favorite: next, favoritePending: false }
          : result
      ),
      savedIds,
    });
  } catch {
    page.setData({
      favoriteError: next ? "收藏失败，请重试" : "取消收藏失败，请重试",
      favoritePendingId: "",
      results: page.data.results.map((result) =>
        result.id === articleId
          ? { ...result, favorite: current, favoritePending: false }
          : result
      ),
    });
  }
}
