import {
  newsMpCanvasColor,
  resolveNewsMpThemeState,
  type NewsMpThemeInput,
  type NewsMpThemeState,
} from "@sdkwork/news-mp-commons";
import { readNewsSettingsTheme } from "@sdkwork/news-settings";

/**
 * Platform chrome for the mini-program: theme resolution, window canvas, and
 * the WeChat capsule inset.
 *
 * This is the projection/bootstrap layer, which is also where the settings page
 * already bridges `wx` storage into the shared settings runtime. Feature
 * packages stay free of `wx.*` and only receive resolved data.
 */

interface NewsThemeTarget {
  setData(data: Record<string, unknown>): void;
}

interface NewsTabBarHost {
  setData(data: Record<string, unknown>): void;
}

export interface NewsTabBarPage {
  getTabBar?(): NewsTabBarHost | undefined;
}

/** Sync string storage view over `wx` storage, matching the settings bridge. */
const settingsStorage = {
  getItem(key: string): string | null {
    const value = wx.getStorageSync(key);
    return typeof value === "string" ? value : null;
  },
  removeItem(key: string): void {
    wx.removeStorageSync(key);
  },
  setItem(key: string, value: string): void {
    wx.setStorageSync(key, value);
  },
};

/**
 * Settings storage port for the shared settings runtime.
 *
 * The mini-program keeps settings as JSON strings; this adapter is the single
 * translation point so pages and feature packages never call the platform API.
 */
export function createNewsMiniProgramSettingsStorage(): typeof settingsStorage {
  return settingsStorage;
}

const NEWS_CACHE_STORAGE_PREFIX = "sdkwork.news.cache.";

/**
 * Removes only News cache-namespace entries; preferences, saved items, and
 * account state stay intact when the visitor clears the cache.
 */
export function clearNewsMiniProgramCaches(): void {
  try {
    const info = wx.getStorageInfoSync?.();
    if (!info) {
      return;
    }
    for (const key of info.keys) {
      if (key.startsWith(NEWS_CACHE_STORAGE_PREFIX)) {
        wx.removeStorageSync(key);
      }
    }
  } catch {
    // Storage can be unavailable; callers still show confirmation feedback.
  }
}

const themeTargets = new Set<NewsThemeTarget>();
let themeListenerAttached = false;

/** Resolved theme for the current page/tab bar. */
export function readNewsMiniProgramTheme(): NewsMpThemeState {
  return resolveNewsMpThemeState(
    readNewsSettingsTheme(settingsStorage),
    systemPrefersDark(),
  );
}

/** Whether the operating system currently asks for the dark appearance. */
export function systemPrefersDark(): boolean {
  const info = wx.getAppBaseInfo?.() ?? wx.getSystemInfoSync?.();
  return info?.theme === "dark";
}

/**
 * Applies the persisted theme to a page (or the tab bar) and subscribes it to
 * system appearance changes. Safe to call from every `onShow`: the latest
 * persisted accent/appearance always wins.
 */
export function applyNewsMiniProgramTheme(target: NewsThemeTarget): NewsMpThemeState {
  return applyNewsThemeInput(target, readNewsSettingsTheme(settingsStorage));
}

/**
 * Applies an already-resolved settings theme (the settings page re-paints from
 * `onThemeChange` without waiting for the persisted snapshot to land).
 */
export function applyNewsThemeInput(
  target: NewsThemeTarget,
  theme: NewsMpThemeInput,
): NewsMpThemeState {
  const state = resolveNewsMpThemeState(theme, systemPrefersDark());
  themeTargets.add(target);
  target.setData({
    accentClass: state.accentClass,
    themeClass: state.themeClass,
  });
  applyWindowCanvas(state);
  attachThemeListener();
  return state;
}

/** Stops pushing theme updates to a page that is going away. */
export function releaseNewsMiniProgramTheme(target: NewsThemeTarget): void {
  themeTargets.delete(target);
}

/** Pushes `selected` plus the current theme into the custom tab bar. */
export function syncNewsMiniProgramTabBar(
  page: NewsTabBarPage,
  selected: number,
): void {
  const tabBar = page.getTabBar?.();
  if (!tabBar) {
    return;
  }
  const state = readNewsMiniProgramTheme();
  themeTargets.add(tabBar);
  tabBar.setData({
    accentClass: state.accentClass,
    selected,
    themeClass: state.themeClass,
  });
  applyWindowCanvas(state);
  attachThemeListener();
}

/**
 * Horizontal space (px) occupied by the WeChat capsule button, so custom
 * navigation bars can keep their right-side actions clear of it.
 */
export function readCapsuleRightInset(): number {
  const info = wx.getWindowInfo?.();
  const rect = wx.getMenuButtonBoundingClientRect?.();
  if (!info?.windowWidth || !rect) {
    return 0;
  }
  return Math.max(0, Math.round(info.windowWidth - rect.left + 8));
}

/** Scrolls the current page to an element id (account rows act as anchors). */
export function scrollMiniProgramPageTo(selector: string): void {
  wx.pageScrollTo?.({
    duration: 240,
    fail: () => undefined,
    selector,
  });
}

function applyWindowCanvas(state: NewsMpThemeState): void {
  const canvas = newsMpCanvasColor(state.theme);
  wx.setBackgroundColor?.({
    backgroundColor: canvas,
    backgroundColorBottom: canvas,
    backgroundColorTop: canvas,
    fail: () => undefined,
  });
}

function attachThemeListener(): void {
  if (themeListenerAttached || typeof wx.onThemeChange !== "function") {
    return;
  }
  themeListenerAttached = true;
  wx.onThemeChange(() => {
    const state = readNewsMiniProgramTheme();
    for (const target of themeTargets) {
      target.setData({
        accentClass: state.accentClass,
        themeClass: state.themeClass,
      });
    }
    applyWindowCanvas(state);
  });
}
