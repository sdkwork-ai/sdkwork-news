import {
  applyNewsLocaleToDocument,
  resolveNewsInitialLocale,
  type NewsLocaleTag,
} from "@sdkwork/news-settings";

/**
 * Reads `localStorage` without throwing. Privacy-restricted contexts block the
 * storage property itself, and locale detection must still succeed there.
 */
export function readPcLocaleStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/**
 * Resolves and paints the desktop locale before the first React frame: an
 * explicit pick wins, then `?locale=`/`?lang=`, then the browser and OS
 * language evidence, then the app default.
 */
export function resolvePcInitialLocale(): NewsLocaleTag {
  const resolution = resolveNewsInitialLocale({
    search: window.location.search,
    storage: readPcLocaleStorage(),
  });
  applyNewsLocaleToDocument(resolution.locale);
  return resolution.locale;
}
