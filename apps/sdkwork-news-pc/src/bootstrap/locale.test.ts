import { afterEach, describe, expect, it } from "vitest";

import { NEWS_LOCALE_PREFERENCE_STORAGE_KEY } from "@sdkwork/news-settings";

import { resolvePcInitialLocale } from "./locale";

describe("resolvePcInitialLocale", () => {
  afterEach(() => {
    window.localStorage.clear();
    document.documentElement.lang = "";
  });

  it("prefers an explicit language pick over browser evidence", () => {
    window.localStorage.setItem(NEWS_LOCALE_PREFERENCE_STORAGE_KEY, "zh-CN");

    expect(resolvePcInitialLocale()).toBe("zh-CN");
    expect(document.documentElement.lang).toBe("zh-CN");
    expect(document.documentElement.dataset.newsLocale).toBe("zh-CN");
  });

  it("falls back to the detected browser language when nothing was picked", () => {
    expect(resolvePcInitialLocale()).toBe("en-US");
    expect(document.documentElement.lang).toBe("en-US");
  });
});
