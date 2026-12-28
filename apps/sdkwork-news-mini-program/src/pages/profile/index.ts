import {
  NEWS_SAVED_STORAGE_KEY,
  readNewsFavoriteIds,
  toFeedCardView,
  type NewsFeedCardView,
} from "@sdkwork/news-mp-news";

import {
  applyNewsMiniProgramTheme,
  releaseNewsMiniProgramTheme,
  scrollMiniProgramPageTo,
  syncNewsMiniProgramTabBar,
} from "../../bootstrap/chrome.js";
import { getNewsMiniProgramRuntime } from "../../bootstrap/runtime.js";

const PROFILE_TAB_INDEX = 3;
const VERSION = "0.1.0";
const PROFILE_NAME = "本机读者";

interface ProfileRow {
  readonly id: string;
  readonly label: string;
  readonly value: string;
}

interface ProfileGroup {
  readonly id: string;
  readonly rows: readonly ProfileRow[];
  readonly title: string;
}

interface ProfileStatCard {
  readonly hint: string;
  readonly id: string;
  readonly label: string;
  readonly value: string;
}

interface ProfilePageData {
  accentClass: string;
  cards: readonly ProfileStatCard[];
  contact: string;
  errorMessage: string;
  groups: readonly ProfileGroup[];
  identity: string;
  initials: string;
  interests: readonly string[];
  savedCount: number;
  savedItems: readonly NewsFeedCardView[];
  statusBarHeight: number;
  themeClass: string;
  version: string;
}

interface ProfilePageContext {
  data: ProfilePageData;
  setData(data: Partial<ProfilePageData>): void;
  getTabBar?(): { setData(data: Record<string, unknown>): void } | undefined;
}

interface WeixinEvent {
  currentTarget: { dataset: Record<string, string | undefined> };
}

interface ProfilePageConfig {
  data: ProfilePageData;
  onLoad(this: ProfilePageContext): void;
  onShow(this: ProfilePageContext): void;
  onUnload(this: ProfilePageContext): void;
  clearSaved(this: ProfilePageContext): void;
  onCardTap(this: ProfilePageContext, event: WeixinEvent): void;
  onRowTap(this: ProfilePageContext, event: WeixinEvent): void;
  openArticle(this: ProfilePageContext, event: WeixinEvent): void;
  openProfile(this: ProfilePageContext): void;
}

Page<ProfilePageConfig>({
  data: {
    accentClass: "nw-accent-blue",
    cards: [],
    contact: "未提供联系信息",
    errorMessage: "",
    groups: [],
    identity: "本机模式",
    initials: "本",
    interests: ["AI Agent", "供应链", "新能源"],
    savedCount: 0,
    savedItems: [],
    statusBarHeight: 24,
    themeClass: "nw-theme-light",
    version: VERSION,
  },

  onLoad() {
    this.setData({
      statusBarHeight: getNewsMiniProgramRuntime().host.statusBarHeight(),
    });
  },

  onShow() {
    applyNewsMiniProgramTheme(this);
    syncNewsMiniProgramTabBar(this, PROFILE_TAB_INDEX);
    void loadProfile(this);
  },

  onUnload() {
    releaseNewsMiniProgramTheme(this);
  },

  clearSaved() {
    const runtime = getNewsMiniProgramRuntime();
    void runtime.host.setStorage(NEWS_SAVED_STORAGE_KEY, []).then(() => {
      this.setData({ savedItems: [] });
      applyCounts(this, 0);
      void runtime.host.showToast("已清空收藏");
    });
  },

  onCardTap(event) {
    const id = event.currentTarget.dataset.id;
    if (id === "saved") {
      scrollMiniProgramPageTo("#profile-saved");
      return;
    }
    if (id === "interests") {
      scrollMiniProgramPageTo("#profile-interests");
      return;
    }
    if (id === "search") {
      void getNewsMiniProgramRuntime().host.navigateTo("/pages/search/index");
    }
  },

  onRowTap(event) {
    const id = event.currentTarget.dataset.id;
    if (id === "settings") {
      void getNewsMiniProgramRuntime().host.navigateTo("/pages/settings/index");
      return;
    }
    if (id === "saved") {
      scrollMiniProgramPageTo("#profile-saved");
      return;
    }
    if (id === "interests") {
      scrollMiniProgramPageTo("#profile-interests");
      return;
    }
    if (id === "about") {
      void getNewsMiniProgramRuntime().host.showToast(`SDKWork News ${VERSION}`);
    }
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

  openProfile() {
    void getNewsMiniProgramRuntime().host.showToast("资料编辑将在正式版本开放");
  },
});

async function loadProfile(page: ProfilePageContext): Promise<void> {
  const runtime = getNewsMiniProgramRuntime();
  try {
    const savedIds = await readNewsFavoriteIds(runtime.host);
    const articles = await Promise.all(
      savedIds.slice(0, 5).map((id) =>
        runtime.service.getArticle(id).catch(() => undefined)
      ),
    );
    const savedItems = articles
      .filter((article): article is NonNullable<typeof article> => Boolean(article))
      .map(toFeedCardView);
    page.setData({
      errorMessage: "",
      savedItems,
    });
    applyCounts(page, savedIds.length);
  } catch (error) {
    page.setData({
      errorMessage: error instanceof Error ? error.message : "收藏加载失败",
    });
  }
}

/** Keeps the header cards, group rows and counts in sync with favourites. */
function applyCounts(page: ProfilePageContext, savedCount: number): void {
  const interests = page.data.interests;
  page.setData({
    cards: [
      {
        hint: "查看清单",
        id: "saved",
        label: "收藏",
        value: `${savedCount} 篇`,
      },
      {
        hint: "去发现",
        id: "interests",
        label: "兴趣",
        value: `${interests.length} 个`,
      },
    ],
    groups: [
      {
        id: "content",
        rows: [
          { id: "saved", label: "我的收藏", value: `${savedCount} 篇` },
          { id: "interests", label: "兴趣专题", value: `${interests.length} 个` },
        ],
        title: "内容与数据",
      },
      {
        id: "preferences",
        rows: [{ id: "settings", label: "设置", value: "主题 · 通知 · 隐私" }],
        title: "偏好设置",
      },
      {
        id: "about",
        rows: [{ id: "about", label: "关于", value: VERSION }],
        title: "关于",
      },
    ],
    initials: initialsOf(PROFILE_NAME),
    savedCount,
  });
}

function initialsOf(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) {
    return "U";
  }
  if (/^[\x00-\x7F]+$/u.test(trimmed)) {
    return trimmed.slice(0, 2).toUpperCase();
  }
  return Array.from(trimmed)[0] ?? "U";
}
