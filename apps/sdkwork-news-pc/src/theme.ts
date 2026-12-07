import {
  resolveNewsPcTheme,
  type NewsPcAccent,
  type NewsPcAccountStorage,
  type NewsPcTheme,
} from "@sdkwork/news-pc-account";
import { readNewsSettingsTheme } from "@sdkwork/news-settings";

const ACCENTS: readonly NewsPcAccent[] = ["blue", "cyan", "violet", "emerald", "amber"];

/**
 * Reads the persisted theme and lets a preview URL override it:
 * `?theme=dark|light|system&accent=blue|cyan|violet|emerald|amber`.
 */
export function readInitialPcTheme(storage?: NewsPcAccountStorage): NewsPcTheme {
  const stored = readNewsSettingsTheme(storage ?? window.localStorage);
  const params = new URLSearchParams(window.location.search);
  const theme = params.get("theme");
  const accent = params.get("accent") as NewsPcAccent | null;
  return {
    accent: accent && ACCENTS.includes(accent) ? accent : stored.accent,
    appearance: theme === "dark" || theme === "light" || theme === "system"
      ? theme
      : stored.appearance,
  };
}

/** Applies the resolved theme before React paints the first frame. */
export function applyPcTheme(theme: NewsPcTheme): void {
  const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const resolved = resolveNewsPcTheme(theme, systemPrefersDark);
  const root = document.documentElement;
  root.dataset.newsTheme = resolved;
  root.dataset.newsAccent = theme.accent;
  root.style.colorScheme = resolved;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", resolved === "dark" ? "#070f1d" : "#f3f6fc");
}
