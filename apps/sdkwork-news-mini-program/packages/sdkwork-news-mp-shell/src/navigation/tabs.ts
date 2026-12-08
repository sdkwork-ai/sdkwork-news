import { NEWS_MINI_PROGRAM_ROUTES } from "@sdkwork/news-mp-core";

export type NewsMiniProgramTabId = "feed" | "ranking" | "topics" | "profile";

/** Theme accents the H5 shell supports (`theme.css` accent tables). */
export type NewsMiniProgramTabAccent =
  | "amber"
  | "blue"
  | "cyan"
  | "emerald"
  | "violet";

export type NewsMiniProgramTabTheme = "dark" | "light";

export interface NewsMiniProgramTabIconState {
  readonly accent: NewsMiniProgramTabAccent;
  readonly theme: NewsMiniProgramTabTheme;
}

export interface NewsMiniProgramTabIcons {
  readonly iconPath: string;
  readonly selectedIconPath: string;
}

export interface NewsMiniProgramTab {
  /** Filled icon for the dark theme's selected state. */
  readonly darkSelectedIconPath: string;
  /** Outline icon for the dark theme's inactive state. */
  readonly darkIconPath: string;
  /** Asset stem used to resolve theme and accent aware icon files. */
  readonly iconFile: string;
  readonly iconPath: string;
  readonly id: NewsMiniProgramTabId;
  readonly labelKey: string;
  readonly pagePath: string;
  readonly routeId: string;
  readonly selectedIconPath: string;
}

export const NEWS_MINI_PROGRAM_TAB_ACCENTS: readonly NewsMiniProgramTabAccent[] = [
  "blue",
  "cyan",
  "violet",
  "emerald",
  "amber",
];

export const NEWS_MINI_PROGRAM_TABS: readonly NewsMiniProgramTab[] = [
  {
    darkIconPath: "assets/tabbar/home-dark.png",
    darkSelectedIconPath: "assets/tabbar/home-active-blue-dark.png",
    iconFile: "home",
    iconPath: "assets/tabbar/home.png",
    id: "feed",
    labelKey: "nav.home",
    pagePath: "pages/feed/index",
    routeId: NEWS_MINI_PROGRAM_ROUTES.feed,
    selectedIconPath: "assets/tabbar/home-active-blue.png",
  },
  {
    darkIconPath: "assets/tabbar/ranking-dark.png",
    darkSelectedIconPath: "assets/tabbar/ranking-active-blue-dark.png",
    iconFile: "ranking",
    iconPath: "assets/tabbar/ranking.png",
    id: "ranking",
    labelKey: "nav.ranking",
    pagePath: "pages/ranking/index",
    routeId: NEWS_MINI_PROGRAM_ROUTES.ranking,
    selectedIconPath: "assets/tabbar/ranking-active-blue.png",
  },
  {
    darkIconPath: "assets/tabbar/topics-dark.png",
    darkSelectedIconPath: "assets/tabbar/topics-active-blue-dark.png",
    iconFile: "topics",
    iconPath: "assets/tabbar/topics.png",
    id: "topics",
    labelKey: "nav.topics",
    pagePath: "pages/topics/index",
    routeId: NEWS_MINI_PROGRAM_ROUTES.topics,
    selectedIconPath: "assets/tabbar/topics-active-blue.png",
  },
  {
    darkIconPath: "assets/tabbar/profile-dark.png",
    darkSelectedIconPath: "assets/tabbar/profile-active-blue-dark.png",
    iconFile: "profile",
    iconPath: "assets/tabbar/profile.png",
    id: "profile",
    labelKey: "nav.account",
    pagePath: "pages/profile/index",
    routeId: NEWS_MINI_PROGRAM_ROUTES.profile,
    selectedIconPath: "assets/tabbar/profile-active-blue.png",
  },
];

export const NEWS_MINI_PROGRAM_TAB_ROOTS: readonly string[] =
  NEWS_MINI_PROGRAM_TABS.map((tab) => tab.pagePath);

/**
 * Resolves the inactive and selected tab icon files for one theme and accent.
 * Inactive icons follow `--nw-faint`; selected icons follow `--nw-accent`, so
 * every accent keeps the colour, filled-icon and light-dot signals in both
 * themes (`H5_UI_BASELINE.md` §3.1).
 */
export function resolveNewsMiniProgramTabIcons(
  tab: Pick<NewsMiniProgramTab, "iconFile">,
  state: NewsMiniProgramTabIconState,
): NewsMiniProgramTabIcons {
  const themeSuffix = state.theme === "dark" ? "-dark" : "";
  return {
    iconPath: `assets/tabbar/${tab.iconFile}${themeSuffix}.png`,
    selectedIconPath:
      `assets/tabbar/${tab.iconFile}-active-${state.accent}${themeSuffix}.png`,
  };
}
