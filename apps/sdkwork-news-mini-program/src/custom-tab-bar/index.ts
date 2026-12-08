import {
  NEWS_MINI_PROGRAM_TABS,
  NEWS_MINI_PROGRAM_TAB_ACCENTS,
  resolveNewsMiniProgramTabIcons,
  type NewsMiniProgramTabAccent,
} from "@sdkwork/news-mp-shell";

import {
  applyNewsMiniProgramTheme,
  releaseNewsMiniProgramTheme,
} from "../bootstrap/chrome.js";
import { getNewsMiniProgramRuntime } from "../bootstrap/runtime.js";

const TAB_LABELS: Readonly<Record<string, string>> = {
  feed: "首页",
  profile: "我的",
  ranking: "热榜",
  topics: "专题",
};

interface TabBarItem {
  iconPath: string;
  id: string;
  label: string;
  pagePath: string;
  selectedIconPath: string;
}

interface TabBarData {
  accentClass: string;
  selected: number;
  tabs: TabBarItem[];
  themeClass: string;
}

interface TabBarContext {
  data: TabBarData;
  setData(data: Partial<TabBarData>): void;
}

interface TabBarTapEvent {
  currentTarget: { dataset: Record<string, string | undefined> };
}

interface TabBarConfig {
  data: TabBarData;
  attached(this: TabBarContext): void;
  detached(this: TabBarContext): void;
  observers: Record<string, (this: TabBarContext) => void>;
  onTabTap(this: TabBarContext, event: TabBarTapEvent): void;
}

/**
 * Builds the icon pair for the current theme and accent. The inactive icon
 * follows `--nw-faint`; the selected icon follows `--nw-accent`, so tab icons
 * keep the colour, filled-icon and light-dot signals for every accent.
 */
function buildTabs(themeClass: string, accentClass: string): TabBarItem[] {
  const theme = themeClass === "nw-theme-dark" ? "dark" : "light";
  const accentValue = accentClass.replace("nw-accent-", "");
  const accent: NewsMiniProgramTabAccent = (NEWS_MINI_PROGRAM_TAB_ACCENTS as readonly string[])
    .includes(accentValue)
    ? (accentValue as NewsMiniProgramTabAccent)
    : "blue";
  return NEWS_MINI_PROGRAM_TABS.map((tab) => {
    const paths = resolveNewsMiniProgramTabIcons(tab, { accent, theme });
    return {
      iconPath: `/${paths.iconPath}`,
      id: tab.id,
      label: TAB_LABELS[tab.id] ?? tab.id,
      pagePath: `/${tab.pagePath}`,
      selectedIconPath: `/${paths.selectedIconPath}`,
    };
  });
}

/**
 * Custom tab bar (baseline §3.1): glass background, 58px + safe area height,
 * 10px labels, faint/accent colour switch, filled active icon and the 5px
 * accent light dot. The four tab roots stay the mini-program's existing set
 * (首页 / 热榜 / 专题 / 我的).
 */
Component<TabBarConfig>({
  data: {
    accentClass: "nw-accent-blue",
    selected: 0,
    tabs: buildTabs("nw-theme-light", "nw-accent-blue"),
    themeClass: "nw-theme-light",
  },

  observers: {
    "accentClass, themeClass"(this: TabBarContext) {
      this.setData({
        tabs: buildTabs(this.data.themeClass, this.data.accentClass),
      });
    },
  },

  attached() {
    applyNewsMiniProgramTheme(this);
  },

  detached() {
    releaseNewsMiniProgramTheme(this);
  },

  onTabTap(event) {
    const path = event.currentTarget.dataset.path;
    if (!path) {
      return;
    }
    void getNewsMiniProgramRuntime().host.switchTab(path);
  },
});
