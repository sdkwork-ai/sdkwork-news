import { describe, expect, it } from "vitest";

import {
  applyNewsLocaleToDocument,
  clearNewsLocalePreference,
  createNewsLocaleRuntime,
  detectNewsBrowserLocales,
  detectNewsOperatingSystemLocales,
  detectNewsTimeZone,
  findNewsLocale,
  NEWS_DEFAULT_LOCALE,
  NEWS_LOCALE_PREFERENCE_STORAGE_KEY,
  normalizeNewsLocale,
  readNewsLocalePreference,
  resolveNewsInitialLocale,
  resolveNewsLocaleOverride,
  resolveNewsTimeZoneLocaleHint,
  writeNewsLocalePreference,
  type NewsLocaleDetectScope,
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

interface MutableScope extends NewsLocaleDetectScope {
  navigator: { language?: string; languages?: string[]; userLanguage?: string };
  intl: { resolvedOptions(): { locale?: string; timeZone?: string } };
}

function createScope(
  browserLanguages: string[] = [],
  operatingSystemLocale?: string,
  timeZone?: string,
): MutableScope {
  const scope: MutableScope = {
    intl: {
      resolvedOptions: () => ({
        locale: operatingSystemLocale,
        timeZone,
      }),
    },
    navigator: {
      language: browserLanguages[0],
      languages: [...browserLanguages],
    },
  };
  return scope;
}

describe("normalizeNewsLocale", () => {
  it("collapses language, script, and region variants onto supported locales", () => {
    expect(normalizeNewsLocale("zh")).toBe("zh-CN");
    expect(normalizeNewsLocale("zh-Hans-CN")).toBe("zh-CN");
    expect(normalizeNewsLocale("zh-TW")).toBe("zh-CN");
    expect(normalizeNewsLocale("zh_HK")).toBe("zh-CN");
    expect(normalizeNewsLocale("en")).toBe("en-US");
    expect(normalizeNewsLocale("en-GB")).toBe("en-US");
    expect(normalizeNewsLocale("EN-us")).toBe("en-US");
  });

  it("refuses unsupported or malformed locales instead of guessing", () => {
    expect(normalizeNewsLocale("fr-FR")).toBeUndefined();
    expect(normalizeNewsLocale("ja-JP")).toBeUndefined();
    expect(normalizeNewsLocale("not a locale")).toBeUndefined();
    expect(normalizeNewsLocale("")).toBeUndefined();
    expect(normalizeNewsLocale(undefined)).toBeUndefined();
  });
});

describe("OS and browser detection", () => {
  it("reads the ordered browser preference list", () => {
    const scope = createScope(["fr-FR", "zh-CN", "en-US"]);
    expect(detectNewsBrowserLocales(scope)).toEqual(["fr-FR", "zh-CN", "en-US"]);
  });

  it("falls back to navigator.language and legacy userLanguage", () => {
    const scope: MutableScope = {
      intl: { resolvedOptions: () => ({}) },
      navigator: { language: "zh-CN", languages: [], userLanguage: "en-US" },
    };
    expect(detectNewsBrowserLocales(scope)).toEqual(["zh-CN", "en-US"]);
  });

  it("reads the operating-system locale from the runtime Intl default", () => {
    expect(
      detectNewsOperatingSystemLocales(createScope([], "zh-CN", "Asia/Shanghai")),
    ).toEqual(["zh-CN"]);
    expect(detectNewsOperatingSystemLocales(createScope([], undefined))).toEqual([]);
  });

  it("reads the OS time zone and maps it to a region hint", () => {
    expect(detectNewsTimeZone(createScope([], "en-US", "Asia/Shanghai"))).toBe(
      "Asia/Shanghai",
    );
    expect(resolveNewsTimeZoneLocaleHint("Asia/Shanghai")).toBe("zh-CN");
    expect(resolveNewsTimeZoneLocaleHint("Asia/Taipei")).toBe("zh-CN");
    expect(resolveNewsTimeZoneLocaleHint("Europe/Berlin")).toBe("en-US");
    expect(resolveNewsTimeZoneLocaleHint(undefined)).toBeUndefined();
  });

  it("returns the first candidate the app can render", () => {
    expect(findNewsLocale(["fr-FR", "en-GB", "zh-CN"])).toBe("en-US");
    expect(findNewsLocale(["fr-FR", "de-DE"])).toBeUndefined();
    expect(findNewsLocale([null, undefined, "zh-TW"])).toBe("zh-CN");
  });
});

describe("resolveNewsInitialLocale", () => {
  it("lets an explicit pick win over URL, browser, and OS evidence", () => {
    const storage = createStorage({
      [NEWS_LOCALE_PREFERENCE_STORAGE_KEY]: "zh-CN",
    });
    expect(resolveNewsInitialLocale({
      scope: createScope(["en-US"], "en-US", "Europe/Berlin"),
      search: "?locale=en-US",
      storage,
    })).toEqual({ locale: "zh-CN", source: "preference" });
  });

  it("lets a preview URL override browser and OS evidence", () => {
    expect(resolveNewsInitialLocale({
      scope: createScope(["en-US"], "en-US"),
      search: "?lang=zh",
    })).toEqual({ locale: "zh-CN", source: "url" });
    expect(resolveNewsLocaleOverride("?locale=fr-FR")).toBeUndefined();
  });

  it("prefers the browser list over the OS locale", () => {
    expect(resolveNewsInitialLocale({
      scope: createScope(["en-US"], "zh-CN", "Asia/Shanghai"),
    })).toEqual({ locale: "en-US", source: "browser" });
  });

  it("falls through an unsupported browser list to the OS locale", () => {
    expect(resolveNewsInitialLocale({
      scope: createScope(["fr-FR"], "zh-CN", "Asia/Shanghai"),
    })).toEqual({ locale: "zh-CN", source: "os" });
  });

  it("uses the OS time zone only as the last region hint", () => {
    expect(resolveNewsInitialLocale({
      scope: createScope(["fr-FR"], "fr-FR", "Asia/Shanghai"),
    })).toEqual({ locale: "zh-CN", source: "timezone" });
    expect(resolveNewsInitialLocale({
      scope: createScope(["fr-FR"], "fr-FR", "Europe/Berlin"),
    })).toEqual({ locale: "en-US", source: "timezone" });
  });

  it("falls back to the application default with no evidence at all", () => {
    expect(resolveNewsInitialLocale({
      scope: createScope([], undefined, undefined),
    })).toEqual({ locale: NEWS_DEFAULT_LOCALE, source: "default" });
  });
});

describe("explicit locale preference storage", () => {
  it("round-trips, normalizes, and clears the explicit pick", () => {
    const storage = createStorage();
    writeNewsLocalePreference(storage, "en-US");
    expect(readNewsLocalePreference(storage)).toBe("en-US");

    writeNewsLocalePreference(storage, "zh-TW");
    expect(readNewsLocalePreference(storage)).toBe("zh-CN");

    clearNewsLocalePreference(storage);
    expect(readNewsLocalePreference(storage)).toBeUndefined();
  });

  it("treats blocked storage as 'no explicit pick'", () => {
    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => undefined,
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(() => writeNewsLocalePreference(blocked, "en-US")).not.toThrow();
    expect(readNewsLocalePreference(blocked)).toBeUndefined();
  });
});

describe("applyNewsLocaleToDocument", () => {
  it("writes lang, direction, and the locale data hook", () => {
    const root = { dataset: {} as Record<string, string | undefined>, dir: "", lang: "" };
    applyNewsLocaleToDocument("en-US", { documentElement: root });
    expect(root.lang).toBe("en-US");
    expect(root.dir).toBe("ltr");
    expect(root.dataset.newsLocale).toBe("en-US");
  });
});

describe("createNewsLocaleRuntime", () => {
  function createWindowTarget() {
    const listeners = new Set<() => void>();
    return {
      addEventListener: (_type: string, listener: () => void) => {
        listeners.add(listener);
      },
      emitLanguageChange: () => {
        for (const listener of listeners) {
          listener();
        }
      },
      listenerCount: () => listeners.size,
      removeEventListener: (_type: string, listener: () => void) => {
        listeners.delete(listener);
      },
    };
  }

  function createDocumentTarget() {
    return {
      documentElement: {
        dataset: {} as Record<string, string | undefined>,
        dir: "",
        lang: "",
      },
    };
  }

  it("paints the detected locale before the first render", () => {
    const documentTarget = createDocumentTarget();
    const runtime = createNewsLocaleRuntime({
      scope: createScope(["fr-FR"], "zh-CN", "Asia/Shanghai"),
      targetDocument: documentTarget,
      targetWindow: createWindowTarget(),
    });

    expect(runtime.getSnapshot()).toEqual({
      explicit: false,
      locale: "zh-CN",
      source: "os",
    });
    expect(documentTarget.documentElement.lang).toBe("zh-CN");
    expect(documentTarget.documentElement.dataset.newsLocale).toBe("zh-CN");
    runtime.dispose();
  });

  it("notifies subscribers when an explicit locale is applied and persisted", () => {
    const storage = createStorage();
    const documentTarget = createDocumentTarget();
    const runtime = createNewsLocaleRuntime({
      scope: createScope(["zh-CN"]),
      storage,
      targetDocument: documentTarget,
      targetWindow: createWindowTarget(),
    });
    let notifications = 0;
    runtime.subscribe(() => {
      notifications += 1;
    });

    expect(runtime.setLocale("en-US")).toBe("en-US");
    expect(notifications).toBe(1);
    expect(documentTarget.documentElement.lang).toBe("en-US");
    expect(readNewsLocalePreference(storage)).toBe("en-US");
    expect(runtime.getSnapshot()).toEqual({
      explicit: true,
      locale: "en-US",
      source: "preference",
    });
    runtime.dispose();
  });

  it("follows OS/browser language changes until the visitor picks one", () => {
    const storage = createStorage();
    const windowTarget = createWindowTarget();
    const scope = createScope(["zh-CN"], "zh-CN", "Asia/Shanghai");
    const runtime = createNewsLocaleRuntime({
      scope,
      storage,
      targetDocument: createDocumentTarget(),
      targetWindow: windowTarget,
    });
    expect(runtime.getSnapshot().locale).toBe("zh-CN");

    scope.navigator.languages = ["en-US"];
    scope.navigator.language = "en-US";
    windowTarget.emitLanguageChange();
    expect(runtime.getSnapshot()).toEqual({
      explicit: false,
      locale: "en-US",
      source: "browser",
    });

    runtime.setLocale("zh-CN");
    scope.navigator.languages = ["en-US"];
    scope.navigator.language = "en-US";
    windowTarget.emitLanguageChange();
    expect(runtime.getSnapshot().locale).toBe("zh-CN");
    runtime.dispose();
  });

  it("stops listening after dispose", () => {
    const windowTarget = createWindowTarget();
    const runtime = createNewsLocaleRuntime({
      scope: createScope(["zh-CN"]),
      targetWindow: windowTarget,
    });
    expect(windowTarget.listenerCount()).toBe(1);
    runtime.dispose();
    expect(windowTarget.listenerCount()).toBe(0);
  });
});
