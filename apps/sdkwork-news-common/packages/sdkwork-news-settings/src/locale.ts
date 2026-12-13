/**
 * SDKWork News locale vocabulary shared by every browser surface.
 *
 * Locale selection belongs to the runtime bootstrap (I18N_SPEC section 7):
 * feature packages never inspect `navigator`, cookies, or SDK headers on their
 * own. This module owns the supported locale set, the runtime i18n config, and
 * the canonical normalization used before any locale comparison.
 */

/** Locales the News browser surfaces ship translated copy for. */
export const NEWS_SUPPORTED_LOCALES = ["zh-CN", "en-US"] as const;

export type NewsLocaleTag = (typeof NEWS_SUPPORTED_LOCALES)[number];

/** Locale painted when no evidence points at another supported locale. */
export const NEWS_DEFAULT_LOCALE: NewsLocaleTag = "zh-CN";

/** Locale used when a requested locale has no catalog fragment. */
export const NEWS_FALLBACK_LOCALE: NewsLocaleTag = "en-US";

export type NewsLocaleSource =
  | "preference"
  | "url"
  | "browser"
  | "os"
  | "timezone"
  | "default";

export interface NewsI18nRuntimeConfig {
  readonly activeLocales: readonly NewsLocaleTag[];
  readonly defaultLocale: NewsLocaleTag;
  readonly fallbackLocale: NewsLocaleTag;
  readonly loadingStrategy: "eager-core-lazy-feature";
  readonly supportedLocales: readonly NewsLocaleTag[];
}

/**
 * Explicit bootstrap locale configuration. Browser surfaces keep the core
 * English shell copy eager and load the resolved locale before the first paint;
 * no locale is split across route fragments yet.
 */
export const NEWS_I18N_RUNTIME_CONFIG: NewsI18nRuntimeConfig = Object.freeze({
  activeLocales: NEWS_SUPPORTED_LOCALES,
  defaultLocale: NEWS_DEFAULT_LOCALE,
  fallbackLocale: NEWS_FALLBACK_LOCALE,
  loadingStrategy: "eager-core-lazy-feature",
  supportedLocales: NEWS_SUPPORTED_LOCALES,
});

export interface NewsLocaleResolution {
  readonly locale: NewsLocaleTag;
  /** Evidence that produced the locale, kept for diagnostics and tests. */
  readonly source: NewsLocaleSource;
}

/**
 * Normalizes a BCP 47 tag (or a language-only tag) onto the supported locale
 * vocabulary. Region and script variants collapse onto the closest shipped
 * locale: every Chinese variant resolves to `zh-CN`, every English variant to
 * `en-US`. Unsupported languages return `undefined` instead of guessing.
 */
export function normalizeNewsLocale(
  value?: string | null,
): NewsLocaleTag | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const candidate = value.trim().replace(/_/gu, "-");
  if (!candidate) {
    return undefined;
  }
  let canonical: string;
  try {
    canonical = Intl.getCanonicalLocales(candidate)[0] ?? candidate;
  } catch {
    return undefined;
  }
  const language = canonical.split("-")[0]?.toLowerCase() ?? "";
  if (language === "zh") {
    return "zh-CN";
  }
  if (language === "en") {
    return "en-US";
  }
  return undefined;
}

/**
 * Returns the first candidate that normalizes onto a supported locale.
 * Candidate order is the caller's preference order and is never re-sorted, so
 * the browser language list keeps its meaning.
 */
export function findNewsLocale(
  candidates: Iterable<string | null | undefined>,
): NewsLocaleTag | undefined {
  for (const candidate of candidates) {
    const locale = normalizeNewsLocale(candidate);
    if (locale) {
      return locale;
    }
  }
  return undefined;
}
