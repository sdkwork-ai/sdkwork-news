import {
  resolveNewsFailureStatus,
  type NewsLoadStatus,
} from "@sdkwork/news-mp-commons";
import {
  toFeedCardView,
  toRankingRows,
  type NewsRankingRow,
} from "@sdkwork/news-mp-news";

import {
  applyNewsMiniProgramTheme,
  releaseNewsMiniProgramTheme,
  syncNewsMiniProgramTabBar,
} from "../../bootstrap/chrome.js";
import { getNewsMiniProgramRuntime } from "../../bootstrap/runtime.js";

const RANKING_TAB_INDEX = 1;

interface RankingPageData {
  accentClass: string;
  rankingError: string;
  rows: readonly NewsRankingRow[];
  status: NewsLoadStatus;
  statusBarHeight: number;
  themeClass: string;
}

interface RankingPageContext {
  data: RankingPageData;
  setData(data: Partial<RankingPageData>): void;
  getTabBar?(): { setData(data: Record<string, unknown>): void } | undefined;
}

interface WeixinEvent {
  currentTarget: { dataset: Record<string, string | undefined> };
}

interface RankingPageConfig {
  data: RankingPageData;
  onLoad(this: RankingPageContext): void;
  onShow(this: RankingPageContext): void;
  onUnload(this: RankingPageContext): void;
  onShareAppMessage(): { title: string; path: string };
  openArticle(this: RankingPageContext, event: WeixinEvent): void;
  retry(this: RankingPageContext): void;
}

Page<RankingPageConfig>({
  data: {
    accentClass: "nw-accent-blue",
    rankingError: "",
    rows: [],
    status: "loading",
    statusBarHeight: 24,
    themeClass: "nw-theme-light",
  },

  onLoad() {
    this.setData({
      statusBarHeight: getNewsMiniProgramRuntime().host.statusBarHeight(),
    });
    void loadRanking(this);
  },

  onShow() {
    applyNewsMiniProgramTheme(this);
    syncNewsMiniProgramTabBar(this, RANKING_TAB_INDEX);
  },

  onUnload() {
    releaseNewsMiniProgramTheme(this);
  },

  onShareAppMessage() {
    return { path: "/pages/ranking/index", title: "SDKWork 头条 · 今日热榜" };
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

  retry() {
    void loadRanking(this);
  },
});

async function loadRanking(page: RankingPageContext): Promise<void> {
  page.setData({ rankingError: "", status: "loading" });
  try {
    const result = await getNewsMiniProgramRuntime().service.listTrending();
    const views = result.items.map(toFeedCardView);
    page.setData({
      rows: toRankingRows(views),
      status: views.length > 0 ? "ready" : "empty",
    });
  } catch (error) {
    const status = resolveNewsFailureStatus(error);
    page.setData({
      rankingError: status === "unavailable"
        ? "热榜服务未连接"
        : "实时热榜暂不可用",
      status,
    });
  }
}
