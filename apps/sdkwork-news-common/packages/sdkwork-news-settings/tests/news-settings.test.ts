import { describe, expect, it, vi } from "vitest";

import {
  createNewsSettingsCatalog,
  createNewsSettingsMessages,
  createNewsSettingsRuntime,
  createNewsSettingsStore,
  NEWS_SETTINGS_IDS,
  NEWS_SETTINGS_SECTION_IDS,
  readLegacyPreferences,
  readNewsSettingsFontSize,
  readNewsSettingsTheme,
  readNewsSettingsValues,
  resolveNewsThemeFromValues,
  seedValuesFromPreferences,
} from "../src/index.ts";

function createStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    removeItem: (key: string) => {
      values.delete(key);
    },
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
    values,
  };
}

function legacyFixture() {
  return JSON.stringify({
    accent: "violet",
    appearance: "dark",
    language: "en-US",
    notifications: {
      agentDigests: false,
      breakingNews: true,
      enabled: false,
      quietHours: false,
    },
    offlineWifiOnly: false,
    privacy: {
      agentLearning: false,
      analytics: true,
      personalizedNews: false,
    },
  });
}

describe("news settings catalog", () => {
  it("extends the appbase baseline with News groups, sections, and settings", () => {
    const catalog = createNewsSettingsCatalog();
    expect(catalog.settingById[NEWS_SETTINGS_IDS.appearanceAccent]).toBeDefined();
    expect(catalog.settingById[NEWS_SETTINGS_IDS.readingAutoSummary]).toBeDefined();
    expect(catalog.sectionById[NEWS_SETTINGS_SECTION_IDS.reading]?.groupId).toBe("reading");
    expect(catalog.sectionById[NEWS_SETTINGS_SECTION_IDS.membership]?.groupId).toBe("account");
    expect(catalog.settingById[NEWS_SETTINGS_IDS.accountSignOut]?.ui?.destructive).toBe(true);
    expect(catalog.settingById[NEWS_SETTINGS_IDS.appearanceTheme]).toBeDefined();
    expect(catalog.settingById[NEWS_SETTINGS_IDS.languageLocale]).toBeDefined();
  });

  it("ships zh-CN and en-US copy for News-owned settings", () => {
    expect(createNewsSettingsMessages("zh-CN").messages["news.settings.appearance.accent.title"]).toBe("主题色");
    expect(createNewsSettingsMessages("en-US").messages["news.settings.appearance.accent.title"]).toBe("Accent color");
    expect(createNewsSettingsMessages("zh-CN").messages["news.settings.page.title"]).toBe("设置");
    expect(createNewsSettingsMessages("en-US").messages["news.settings.page.title"]).toBe("Settings");
  });
});

describe("news settings store", () => {
  it("seeds the first snapshot from legacy account preferences", async () => {
    const storage = createStorage({
      "sdkwork.news.account.local-state.demo.v1": legacyFixture(),
    });
    const store = createNewsSettingsStore({ storage });
    const snapshot = await store.load({
      appId: "sdkwork-news",
      namespace: "preferences",
      scope: "user",
    });
    expect(snapshot?.values[NEWS_SETTINGS_IDS.appearanceTheme]).toBe("dark");
    expect(snapshot?.values[NEWS_SETTINGS_IDS.appearanceAccent]).toBe("violet");
    // Legacy account state always stored the old "zh-CN" default and never
    // exposed a picker, so its language field is not an explicit preference.
    expect(snapshot?.values[NEWS_SETTINGS_IDS.languageLocale]).toBeUndefined();
    expect(snapshot?.values[NEWS_SETTINGS_IDS.notificationsEnabled]).toBe(false);
    expect(snapshot?.values[NEWS_SETTINGS_IDS.storageWifiOnly]).toBe(false);
    expect(snapshot?.values[NEWS_SETTINGS_IDS.privacyAnalytics]).toBe(true);
  });

  it("persists, updates, and resets a snapshot", async () => {
    const storage = createStorage();
    const store = createNewsSettingsStore({ storage });
    const query = { appId: "sdkwork-news", namespace: "preferences", scope: "user" as const };

    await store.save({
      changedSettingIds: [NEWS_SETTINGS_IDS.appearanceTheme],
      query,
      values: { [NEWS_SETTINGS_IDS.appearanceTheme]: "light" },
    });
    const loaded = await store.load(query);
    expect(loaded?.values[NEWS_SETTINGS_IDS.appearanceTheme]).toBe("light");

    await store.reset({ query });
    expect(await store.load(query)).toBeNull();
  });

  it("never persists the runtime-derived language locale", async () => {
    const storage = createStorage();
    const store = createNewsSettingsStore({ storage });
    const query = { appId: "sdkwork-news", namespace: "preferences", scope: "user" as const };

    await store.save({
      changedSettingIds: [NEWS_SETTINGS_IDS.appearanceTheme],
      query,
      values: {
        [NEWS_SETTINGS_IDS.appearanceTheme]: "light",
        [NEWS_SETTINGS_IDS.languageLocale]: "en-US",
      },
    });

    const loaded = await store.load(query);
    expect(loaded?.values[NEWS_SETTINGS_IDS.appearanceTheme]).toBe("light");
    expect(loaded?.values[NEWS_SETTINGS_IDS.languageLocale]).toBeUndefined();
  });

  it("does not resurrect a reset seed value on the next save", async () => {
    const storage = createStorage();
    const store = createNewsSettingsStore({
      seed: { accent: "violet" },
      storage,
    });
    const query = { appId: "sdkwork-news", namespace: "preferences", scope: "user" as const };

    await store.save({
      changedSettingIds: [NEWS_SETTINGS_IDS.appearanceTheme],
      query,
      values: { [NEWS_SETTINGS_IDS.appearanceTheme]: "light" },
    });
    expect((await store.load(query))?.values[NEWS_SETTINGS_IDS.appearanceAccent]).toBe("violet");

    await store.reset({
      query,
      settingIds: [NEWS_SETTINGS_IDS.appearanceAccent],
    });
    expect((await store.load(query))?.values[NEWS_SETTINGS_IDS.appearanceAccent]).toBeUndefined();

    await store.save({
      changedSettingIds: [NEWS_SETTINGS_IDS.appearanceTheme],
      query,
      values: { [NEWS_SETTINGS_IDS.appearanceTheme]: "dark" },
    });
    expect((await store.load(query))?.values[NEWS_SETTINGS_IDS.appearanceAccent]).toBeUndefined();
  });

  it("maps legacy preferences to the settings vocabulary", () => {
    const seed = readLegacyPreferences(createStorage({
      "sdkwork.news.account.local-state.production.v1": legacyFixture(),
    }));
    expect(seed?.appearance).toBe("dark");
    expect(seedValuesFromPreferences(seed)[NEWS_SETTINGS_IDS.notificationsAgentDigests]).toBe(false);
  });

  it("resolves the theme and language for boot-time painting", () => {
    const storage = createStorage({
      "sdkwork.news.account.local-state.demo.v1": legacyFixture(),
    });
    expect(readNewsSettingsTheme(storage)).toEqual({ accent: "violet", appearance: "dark" });
    expect(readNewsSettingsValues(storage)[NEWS_SETTINGS_IDS.languageLocale]).toBeUndefined();
    expect(resolveNewsThemeFromValues({})).toEqual({ accent: "blue", appearance: "system" });
  });
});

describe("news settings runtime", () => {
  it("applies theme changes immediately and persists them", async () => {
    const storage = createStorage();
    const onThemeChange = vi.fn();
    const bundle = createNewsSettingsRuntime({
      platform: "mobile-react",
      storage,
      locale: "zh-CN",
      onThemeChange,
    });

    bundle.runtime.update(NEWS_SETTINGS_IDS.appearanceTheme, "dark");
    bundle.runtime.update(NEWS_SETTINGS_IDS.appearanceAccent, "emerald");
    expect(onThemeChange).toHaveBeenLastCalledWith({ accent: "emerald", appearance: "dark" });

    const saved = await bundle.runtime.save();
    expect(saved.status).toBe("saved");
    expect(readNewsSettingsTheme(storage)).toEqual({ accent: "emerald", appearance: "dark" });
    bundle.dispose();
  });

  it("applies font-size changes immediately and persists them", async () => {
    const storage = createStorage();
    const onFontSizeChange = vi.fn();
    const bundle = createNewsSettingsRuntime({
      platform: "pc-react",
      storage,
      locale: "zh-CN",
      onFontSizeChange,
    });

    bundle.runtime.update(NEWS_SETTINGS_IDS.appearanceFontSize, "large");
    expect(onFontSizeChange).toHaveBeenLastCalledWith("large");

    const saved = await bundle.runtime.save();
    expect(saved.status).toBe("saved");
    expect(readNewsSettingsFontSize(storage)).toBe("large");

    bundle.runtime.update(NEWS_SETTINGS_IDS.appearanceFontSize, "small");
    expect(onFontSizeChange).toHaveBeenLastCalledWith("small");
    bundle.dispose();
  });
});
