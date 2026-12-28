import type { NewsH5AccountStorage } from "@sdkwork/news-h5-account";
import {
  resolveNewsH5Theme,
  type NewsH5Accent,
  type NewsH5Theme,
} from "@sdkwork/news-h5-account/theme";
import {
  readNewsSettingsFontSize,
  readNewsSettingsTheme,
  type NewsSettingsFontSize,
} from "@sdkwork/news-settings";

const ACCENTS: readonly NewsH5Accent[] = ["blue", "cyan", "violet", "emerald", "amber"];

/**
 * Reads the persisted theme and lets a preview URL override it:
 * `?theme=dark|light|system&accent=blue|cyan|violet|emerald|amber`.
 */
export function readInitialH5Theme(storage?: NewsH5AccountStorage): NewsH5Theme {
  const stored = readNewsSettingsTheme(storage ?? window.localStorage);
  const params = new URLSearchParams(window.location.search);
  const theme = params.get("theme");
  const accent = params.get("accent") as NewsH5Accent | null;
  return {
    accent: accent && ACCENTS.includes(accent) ? accent : stored.accent,
    appearance: theme === "dark" || theme === "light" || theme === "system"
      ? theme
      : stored.appearance,
  };
}

/** Reads the persisted base font-size preference for boot-time painting. */
export function readInitialH5FontSize(
  storage?: NewsH5AccountStorage,
): NewsSettingsFontSize {
  return readNewsSettingsFontSize(storage ?? window.localStorage);
}

/** Applies the base font-size preference before React paints the first frame. */
export function applyH5FontSize(fontSize: NewsSettingsFontSize): void {
  document.documentElement.dataset.newsFontSize = fontSize;
}

/** Applies the resolved theme before React paints the first frame. */
export function applyH5Theme(theme: NewsH5Theme): void {
  const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const resolved = resolveNewsH5Theme(theme, systemPrefersDark);
  const root = document.documentElement;
  root.dataset.newsTheme = resolved;
  root.dataset.newsAccent = theme.accent;
  root.style.colorScheme = resolved;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", resolved === "dark" ? "#151517" : "#f3f6fc");
}
