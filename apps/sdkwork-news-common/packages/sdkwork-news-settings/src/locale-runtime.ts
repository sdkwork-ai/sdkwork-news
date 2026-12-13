/**
 * Runtime locale resolution for SDKWork News browser surfaces.
 *
 * Bootstrap order (I18N_SPEC section 2 adapted to a browser shell):
 *
 * 1. the visitor's explicit preference saved by the language setting;
 * 2. a `?locale=` / `?lang=` preview override;
 * 3. the browser language preference list;
 * 4. the operating-system locale hint;
 * 5. the OS time-zone region hint;
 * 6. the application default.
 *
 * Only step 1 is persisted. Auto-detected locales are recomputed on every visit
 * and whenever the OS/browser language changes, so a visitor who never picked a
 * language always sees the one their system asks for.
 */
import type { SdkworkStorageLike } from "@sdkwork/settings-core";

import {
  findNewsLocale,
  normalizeNewsLocale,
  NEWS_DEFAULT_LOCALE,
  type NewsLocaleResolution,
  type NewsLocaleTag,
} from "./locale.ts";
import {
  defaultNewsLocaleDetectScope,
  detectNewsBrowserLocales,
  detectNewsOperatingSystemLocales,
  detectNewsTimeZone,
  resolveNewsTimeZoneLocaleHint,
  type NewsLocaleDetectScope,
} from "./locale-detection.ts";

/** Storage key owned by the explicit language picker. */
export const NEWS_LOCALE_PREFERENCE_STORAGE_KEY =
  "sdkwork.news.locale.preference.v1";

export interface NewsLocaleResolveOptions {
  readonly scope?: NewsLocaleDetectScope;
  /** `window.location.search`, read for the preview override. */
  readonly search?: string;
  readonly storage?: SdkworkStorageLike;
}

/**
 * Reads the explicit locale pick. Auto-detected locales are never written here,
 * so a missing value means "keep following the browser/OS language".
 */
export function readNewsLocalePreference(
  storage?: SdkworkStorageLike,
): NewsLocaleTag | undefined {
  if (!storage) {
    return undefined;
  }
  try {
    return normalizeNewsLocale(storage.getItem(NEWS_LOCALE_PREFERENCE_STORAGE_KEY));
  } catch {
    return undefined;
  }
}

/** Persists an explicit pick made through the language setting. */
export function writeNewsLocalePreference(
  storage: SdkworkStorageLike | undefined,
  locale: string,
): void {
  if (!storage) {
    return;
  }
  try {
    storage.setItem(
      NEWS_LOCALE_PREFERENCE_STORAGE_KEY,
      normalizeNewsLocale(locale) ?? NEWS_DEFAULT_LOCALE,
    );
  } catch {
    // Storage can be blocked in privacy-restricted browser contexts.
  }
}

/** Clears the explicit pick so the next read follows the system language. */
export function clearNewsLocalePreference(
  storage?: SdkworkStorageLike,
): void {
  if (!storage) {
    return;
  }
  try {
    storage.removeItem(NEWS_LOCALE_PREFERENCE_STORAGE_KEY);
  } catch {
    // Storage can be blocked in privacy-restricted browser contexts.
  }
}

/** Reads a supported `?locale=` / `?lang=` preview override. */
export function resolveNewsLocaleOverride(
  search?: string,
): NewsLocaleTag | undefined {
  if (!search) {
    return undefined;
  }
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(search);
  } catch {
    return undefined;
  }
  for (const key of ["locale", "lang"]) {
    const locale = normalizeNewsLocale(params.get(key));
    if (locale) {
      return locale;
    }
  }
  return undefined;
}

/**
 * Resolves the locale a fresh visit should load. Diagnostics keep the winning
 * evidence source so callers can report why a language was chosen.
 */
export function resolveNewsInitialLocale(
  options: NewsLocaleResolveOptions = {},
): NewsLocaleResolution {
  const preference = readNewsLocalePreference(options.storage);
  if (preference) {
    return { locale: preference, source: "preference" };
  }
  const override = resolveNewsLocaleOverride(options.search);
  if (override) {
    return { locale: override, source: "url" };
  }
  const scope = options.scope ?? defaultNewsLocaleDetectScope();
  const browserLocale = findNewsLocale(detectNewsBrowserLocales(scope));
  if (browserLocale) {
    return { locale: browserLocale, source: "browser" };
  }
  const operatingSystemLocale = findNewsLocale(
    detectNewsOperatingSystemLocales(scope),
  );
  if (operatingSystemLocale) {
    return { locale: operatingSystemLocale, source: "os" };
  }
  const timeZoneLocale = resolveNewsTimeZoneLocaleHint(
    detectNewsTimeZone(scope),
  );
  if (timeZoneLocale) {
    return { locale: timeZoneLocale, source: "timezone" };
  }
  return { locale: NEWS_DEFAULT_LOCALE, source: "default" };
}

/** True when the resolution comes from an explicit visitor pick. */
export function isNewsLocaleExplicit(
  resolution: NewsLocaleResolution,
): boolean {
  return resolution.source === "preference";
}

export interface NewsLocaleSnapshot extends NewsLocaleResolution {
  /** True when the locale must survive a system language change. */
  readonly explicit: boolean;
}

export interface NewsLocaleRuntime {
  /** Current locale plus the evidence that produced it. */
  getSnapshot(): NewsLocaleSnapshot;
  /** Re-resolves from the OS/browser after a `languagechange` event. */
  followSystem(): NewsLocaleTag;
  /** Applies an explicit or programmatic locale and persists an explicit pick. */
  setLocale(
    locale: string | null | undefined,
    options?: { readonly explicit?: boolean },
  ): NewsLocaleTag;
  subscribe(listener: () => void): () => void;
  dispose(): void;
}

export interface NewsLocaleRuntimeOptions {
  /** Test/bootstrap override that wins over detection. */
  readonly initialLocale?: string | null;
  readonly search?: string;
  /** Detection evidence; defaults to the live browser/OS scope. */
  readonly scope?: NewsLocaleDetectScope;
  readonly storage?: SdkworkStorageLike;
  readonly targetDocument?: NewsLocaleDocumentTarget;
  readonly targetWindow?: NewsLocaleWindowTarget;
}

/** The document surface the runtime paints; `Document` satisfies it. */
export interface NewsLocaleDocumentTarget {
  readonly documentElement?: {
    lang: string;
    dir: string;
    dataset: {
      [name: string]: string | undefined;
    };
  };
}

/** The window surface the runtime listens on; `Window` satisfies it. */
export interface NewsLocaleWindowTarget {
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
}

/**
 * Creates the application-shell locale registry. It owns document language
 * attributes and the `languagechange` listener so no feature component touches
 * browser language on its own.
 */
export function createNewsLocaleRuntime(
  options: NewsLocaleRuntimeOptions = {},
): NewsLocaleRuntime {
  const currentDocument = options.targetDocument ?? readDocument();
  const currentWindow = options.targetWindow ?? readWindow();
  const listeners = new Set<() => void>();
  const initialOverride = normalizeNewsLocale(options.initialLocale);
  let snapshot = createSnapshot(
    initialOverride
      ? { locale: initialOverride, source: "default" }
      : resolveNewsInitialLocale({
        search: options.search,
        scope: options.scope,
        storage: options.storage,
      }),
  );
  applyNewsLocaleToDocument(snapshot.locale, currentDocument);

  function notify(): void {
    for (const listener of listeners) {
      listener();
    }
  }

  function update(next: NewsLocaleResolution): void {
    if (next.locale === snapshot.locale && next.source === snapshot.source) {
      return;
    }
    snapshot = createSnapshot(next);
    applyNewsLocaleToDocument(next.locale, currentDocument);
    notify();
  }

  function followSystem(): NewsLocaleTag {
    if (readNewsLocalePreference(options.storage)) {
      return snapshot.locale;
    }
    update(resolveNewsInitialLocale({
      scope: options.scope,
      search: options.search,
    }));
    return snapshot.locale;
  }

  function handleLanguageChange(): void {
    followSystem();
  }

  currentWindow?.addEventListener("languagechange", handleLanguageChange);

  return {
    dispose() {
      currentWindow?.removeEventListener("languagechange", handleLanguageChange);
      listeners.clear();
    },
    followSystem,
    getSnapshot() {
      return snapshot;
    },
    setLocale(locale, setLocaleOptions = {}) {
      const normalized = normalizeNewsLocale(locale);
      if (!normalized) {
        return snapshot.locale;
      }
      const explicit = setLocaleOptions.explicit ?? true;
      if (explicit) {
        writeNewsLocalePreference(options.storage, normalized);
      }
      update({ locale: normalized, source: explicit ? "preference" : "default" });
      return snapshot.locale;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** Applies a locale to `<html lang>`, `dir`, and the `data-news-locale` hook. */
export function applyNewsLocaleToDocument(
  locale: NewsLocaleTag,
  targetDocument?: NewsLocaleDocumentTarget,
): void {
  const currentDocument = targetDocument ?? readDocument();
  const root = currentDocument?.documentElement;
  if (!root) {
    return;
  }
  root.lang = locale;
  root.dir = resolveNewsLocaleDirection(locale);
  root.dataset.newsLocale = locale;
}

/** Resolves the text direction for the supported locale set. */
export function resolveNewsLocaleDirection(
  _locale?: string | null,
): "ltr" | "rtl" {
  // Both shipped locales are left-to-right; the helper is the future hook.
  return "ltr";
}

function createSnapshot(resolution: NewsLocaleResolution): NewsLocaleSnapshot {
  return Object.freeze({
    explicit: resolution.source === "preference",
    locale: resolution.locale,
    source: resolution.source,
  });
}

function readDocument(): NewsLocaleDocumentTarget | undefined {
  return typeof document === "undefined" ? undefined : document;
}

function readWindow(): NewsLocaleWindowTarget | undefined {
  return typeof window === "undefined" ? undefined : window;
}
