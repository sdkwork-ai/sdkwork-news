/**
 * Browser and operating-system locale evidence.
 *
 * The web platform exposes no direct "operating system language" API, so the
 * adaptive default combines the strongest signals a browser can read:
 *
 * 1. `navigator.languages` / `navigator.language` — the ordered language
 *    preference list; browsers derive it from the OS language and let the user
 *    override it in browser settings.
 * 2. `Intl.DateTimeFormat().resolvedOptions().locale` — the ICU default locale,
 *    which follows the OS locale on native-ish engines and the browser locale in
 *    Chromium. Treated as the operating-system hint.
 * 3. `Intl.DateTimeFormat().resolvedOptions().timeZone` — the OS time zone,
 *    used only as a last-resort region hint when 1 and 2 yield nothing the app
 *    can render.
 *
 * Country is never inferred from IP, cookie, or SDK header: the runtime uses
 * only local configuration the visitor controls (I18N_SPEC section 7).
 */
import {
  findNewsLocale,
  type NewsLocaleTag,
} from "./locale.ts";

/** The subset of `navigator` this module reads. */
export interface NewsNavigatorLike {
  readonly language?: string;
  readonly languages?: readonly string[] | null;
  readonly userLanguage?: string;
}

/** The subset of an `Intl.DateTimeFormat` instance this module reads. */
export interface NewsIntlSourceLike {
  resolvedOptions(): {
    readonly locale?: string;
    readonly timeZone?: string;
  };
}

export interface NewsLocaleDetectScope {
  readonly intl?: NewsIntlSourceLike;
  readonly navigator?: NewsNavigatorLike;
}

/** Time zones where a Chinese locale is the better default for a news reader. */
const CHINESE_TIME_ZONES: ReadonlySet<string> = new Set([
  "Asia/Chongqing",
  "Asia/Harbin",
  "Asia/Hong_Kong",
  "Asia/Kuala_Lumpur",
  "Asia/Macau",
  "Asia/Shanghai",
  "Asia/Singapore",
  "Asia/Taipei",
  "Asia/Urumqi",
]);

/**
 * Builds the detection scope from the current runtime. Every read is guarded so
 * the module also loads in non-browser hosts (mini program, SSR probes).
 */
export function defaultNewsLocaleDetectScope(): NewsLocaleDetectScope {
  const scope: {
    intl?: NewsIntlSourceLike;
    navigator?: NewsNavigatorLike;
  } = {};
  if (typeof navigator !== "undefined") {
    scope.navigator = navigator;
  }
  if (typeof Intl !== "undefined" && typeof Intl.DateTimeFormat === "function") {
    try {
      scope.intl = new Intl.DateTimeFormat();
    } catch {
      // Hosts without a usable Intl implementation fall back to navigator data.
    }
  }
  return scope;
}

/**
 * Returns the visitor's ordered browser language preference list. The order is
 * preserved because it encodes the visitor's own priority.
 */
export function detectNewsBrowserLocales(
  scope: NewsLocaleDetectScope = defaultNewsLocaleDetectScope(),
): string[] {
  const candidateNavigator = scope.navigator;
  if (!candidateNavigator) {
    return [];
  }
  const candidates: Array<string | undefined> = [];
  if (Array.isArray(candidateNavigator.languages)) {
    candidates.push(...candidateNavigator.languages);
  }
  candidates.push(candidateNavigator.language, candidateNavigator.userLanguage);
  return uniqueNonEmpty(candidates);
}

/**
 * Returns operating-system locale hints. `Intl`'s resolved default locale is
 * the only OS-scoped language signal a browser page can read without an
 * explicit permission or native bridge.
 */
export function detectNewsOperatingSystemLocales(
  scope: NewsLocaleDetectScope = defaultNewsLocaleDetectScope(),
): string[] {
  return uniqueNonEmpty([scope.intl?.resolvedOptions().locale]);
}

/** Returns the operating-system time zone, when the runtime exposes one. */
export function detectNewsTimeZone(
  scope: NewsLocaleDetectScope = defaultNewsLocaleDetectScope(),
): string | undefined {
  const timeZone = scope.intl?.resolvedOptions().timeZone;
  return typeof timeZone === "string" && timeZone ? timeZone : undefined;
}

/**
 * Maps an OS time zone onto the supported vocabulary as a last-resort hint.
 *
 * Chinese-language zones resolve to `zh-CN`; any other readable zone resolves to
 * the English fallback, because every other language this reader ships for is
 * English. A missing time zone produces no hint at all.
 */
export function resolveNewsTimeZoneLocaleHint(
  timeZone?: string | null,
): NewsLocaleTag | undefined {
  if (!timeZone) {
    return undefined;
  }
  return CHINESE_TIME_ZONES.has(timeZone) ? "zh-CN" : "en-US";
}

/**
 * Combines the two primary evidence sources in precedence order: the browser
 * preference list first, then the OS hint. The first supported locale wins; a
 * list with no supported entry falls through so the caller can try the next
 * source instead of forcing a wrong language.
 */
export function detectNewsLocaleFromEvidence(
  scope: NewsLocaleDetectScope = defaultNewsLocaleDetectScope(),
): NewsLocaleTag | undefined {
  return findNewsLocale([
    ...detectNewsBrowserLocales(scope),
    ...detectNewsOperatingSystemLocales(scope),
  ]);
}

function uniqueNonEmpty(values: Iterable<string | undefined | null>): string[] {
  const seen = new Set<string>();
  const output: string[] = [];
  for (const value of values) {
    if (typeof value !== "string") {
      continue;
    }
    const trimmed = value.trim();
    if (!trimmed || seen.has(trimmed)) {
      continue;
    }
    seen.add(trimmed);
    output.push(trimmed);
  }
  return output;
}
