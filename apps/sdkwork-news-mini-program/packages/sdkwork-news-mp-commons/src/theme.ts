/**
 * SDKWork News mini-program design tokens.
 *
 * Mirror of the H5 baseline (`docs/quality/parity/H5_UI_BASELINE.md` §1.2/§1.3 and
 * `apps/sdkwork-news-h5/src/theme.css`). The mini-program paints the same token
 * names as CSS custom properties declared in `src/app.wxss`; this table is the
 * authored source that `tests/design-tokens.test.mjs` keeps in sync with that
 * stylesheet.
 *
 * Rules taken from the baseline:
 * - accents are `blue | cyan | violet | emerald | amber`, default `blue`;
 * - appearance is `light | dark | system`, default `system`;
 * - `accent-solid` is identical in both themes (dark solid buttons stay brand
 *   coloured with white text) — only `accent`/`accent-bright` brighten;
 * - hard-coded brand hex values are forbidden in page styles.
 */

export const NEWS_MP_ACCENTS = [
  "blue",
  "cyan",
  "violet",
  "emerald",
  "amber",
] as const;

export type NewsMpAccent = (typeof NEWS_MP_ACCENTS)[number];

export type NewsMpAppearance = "dark" | "light" | "system";

export type NewsMpTheme = "dark" | "light";

/** Accent variable names shared by every palette (baseline §1.3). */
export type NewsMpAccentTokenName =
  | "--nw-accent"
  | "--nw-accent-bright"
  | "--nw-accent-deep"
  | "--nw-accent-glow"
  | "--nw-accent-glow-soft"
  | "--nw-accent-line"
  | "--nw-accent-on-deep"
  | "--nw-accent-soft"
  | "--nw-accent-solid"
  | "--nw-accent-solid-hover";

export type NewsMpAccentTokens = Readonly<
  Record<NewsMpAccentTokenName, string>
>;

export interface NewsMpAccentPalette {
  readonly dark: NewsMpAccentTokens;
  readonly light: NewsMpAccentTokens;
}

/**
 * Light theme base tokens (baseline §1.2, light column).
 *
 * `page` in `src/app.wxss` mirrors this block verbatim and is the app default,
 * which is also the default accent (`blue`).
 */
export const NEWS_MP_LIGHT_TOKENS: Readonly<Record<string, string>> = {
  "--nw-accent": "#1d4ed8",
  "--nw-accent-bright": "#2563eb",
  "--nw-accent-deep": "#0d2a5c",
  "--nw-accent-glow": "rgba(37,99,235,0.3)",
  "--nw-accent-glow-soft": "rgba(37,99,235,0.12)",
  "--nw-accent-line": "#c3d7ff",
  "--nw-accent-on-deep": "#8db8ff",
  "--nw-accent-soft": "#e8f0ff",
  "--nw-accent-solid": "#2563eb",
  "--nw-accent-solid-hover": "#1d4ed8",
  "--nw-bg": "#f3f6fc",
  "--nw-danger": "#d14343",
  "--nw-danger-line": "#f3c2c0",
  "--nw-danger-soft": "#fdecec",
  "--nw-danger-strong": "#b42318",
  "--nw-deep": "#07182f",
  "--nw-deep-2": "#0d2444",
  "--nw-deep-3": "#16345c",
  "--nw-faint": "#8b99ac",
  "--nw-hero-overlay": "rgba(4,12,26,0.92)",
  "--nw-ink": "#0e1a2c",
  "--nw-ink-2": "#35445c",
  "--nw-line": "#e1e8f2",
  "--nw-line-soft": "#eef2f8",
  "--nw-line-strong": "#cbd7e7",
  "--nw-muted": "#65758c",
  "--nw-on-accent": "#ffffff",
  "--nw-on-deep": "#ffffff",
  "--nw-on-deep-2": "#d3e0f2",
  "--nw-on-deep-3": "#93a9c6",
  "--nw-overlay": "rgba(4,13,29,0.58)",
  "--nw-shadow-color": "rgba(15,39,80,0.1)",
  "--nw-shadow-color-soft": "rgba(15,39,80,0.06)",
  "--nw-shadow-color-strong": "rgba(5,18,40,0.32)",
  "--nw-subtle": "#a7b4c4",
  "--nw-success": "#0f9f6e",
  "--nw-success-soft": "#e3f8ef",
  "--nw-surface": "#ffffff",
  "--nw-surface-active": "#e6eef9",
  "--nw-surface-glass": "rgba(255,255,255,0.96)",
  "--nw-surface-hover": "#eff4fb",
  "--nw-surface-soft": "#f8fafd",
  "--nw-surface-sunken": "#eef3fa",
  "--nw-warning": "#b7791f",
  "--nw-warning-soft": "#fdf3e1",
};

/**
 * Dark theme base tokens (baseline §1.2, dark column) with the dark `blue`
 * accent applied, because `blue` is the default accent.
 */
export const NEWS_MP_DARK_TOKENS: Readonly<Record<string, string>> = {
  "--nw-accent": "#7fb1ff",
  "--nw-accent-bright": "#a9c8ff",
  "--nw-accent-deep": "#0d2350",
  "--nw-accent-glow": "rgba(79,141,255,0.32)",
  "--nw-accent-glow-soft": "rgba(79,141,255,0.14)",
  "--nw-accent-line": "rgba(79,141,255,0.34)",
  "--nw-accent-on-deep": "#9cc2ff",
  "--nw-accent-soft": "rgba(79,141,255,0.16)",
  "--nw-accent-solid": "#2f6bff",
  "--nw-accent-solid-hover": "#4f8dff",
  "--nw-bg": "#151517",
  "--nw-danger": "#ff7b7b",
  "--nw-danger-line": "rgba(255,123,123,0.34)",
  "--nw-danger-soft": "rgba(255,123,123,0.13)",
  "--nw-danger-strong": "#ff9b9b",
  "--nw-deep": "#0e0e10",
  "--nw-deep-2": "#151517",
  "--nw-deep-3": "#1c1c1f",
  "--nw-faint": "#7c7f88",
  "--nw-hero-overlay": "rgba(6,6,7,0.94)",
  "--nw-ink": "#f3f3f5",
  "--nw-ink-2": "#c9c9d0",
  "--nw-line": "#2f2f35",
  "--nw-line-soft": "#242428",
  "--nw-line-strong": "#3f3f47",
  "--nw-muted": "#9a9aa3",
  "--nw-on-deep": "#f5f5f7",
  "--nw-on-deep-2": "#d2d2d8",
  "--nw-on-deep-3": "#9c9ca6",
  "--nw-overlay": "rgba(6,6,8,0.74)",
  "--nw-shadow-color": "rgba(0,0,0,0.46)",
  "--nw-shadow-color-soft": "rgba(0,0,0,0.3)",
  "--nw-shadow-color-strong": "rgba(0,0,0,0.66)",
  "--nw-subtle": "#61646d",
  "--nw-success": "#34d399",
  "--nw-success-soft": "rgba(52,211,153,0.14)",
  "--nw-surface": "#1c1c1f",
  "--nw-surface-active": "#2d2d33",
  "--nw-surface-glass": "rgba(21,21,23,0.94)",
  "--nw-surface-hover": "#26262b",
  "--nw-surface-soft": "#202024",
  "--nw-surface-sunken": "#111113",
  "--nw-warning": "#f0b34f",
  "--nw-warning-soft": "rgba(240,179,79,0.14)",
};

/**
 * The five accent palettes (baseline §1.3), including dark `accent-solid`
 * being identical to light for cyan/emerald/amber.
 */
export const NEWS_MP_ACCENT_TOKENS: Readonly<
  Record<NewsMpAccent, NewsMpAccentPalette>
> = {
  amber: {
    dark: {
      "--nw-accent": "#f3b34d",
      "--nw-accent-bright": "#fbd38d",
      "--nw-accent-deep": "#3d2305",
      "--nw-accent-glow": "rgba(251,191,36,0.3)",
      "--nw-accent-glow-soft": "rgba(251,191,36,0.13)",
      "--nw-accent-line": "rgba(251,191,36,0.32)",
      "--nw-accent-on-deep": "#f8c97a",
      "--nw-accent-soft": "rgba(217,119,6,0.16)",
      "--nw-accent-solid": "#d97706",
      "--nw-accent-solid-hover": "#f59e0b",
    },
    light: {
      "--nw-accent": "#b45309",
      "--nw-accent-bright": "#d97706",
      "--nw-accent-deep": "#4a2a05",
      "--nw-accent-glow": "rgba(217,119,6,0.28)",
      "--nw-accent-glow-soft": "rgba(217,119,6,0.11)",
      "--nw-accent-line": "#f2d6a2",
      "--nw-accent-on-deep": "#f7c166",
      "--nw-accent-soft": "#fdf1dc",
      "--nw-accent-solid": "#d97706",
      "--nw-accent-solid-hover": "#b45309",
    },
  },
  blue: {
    dark: {
      "--nw-accent": "#7fb1ff",
      "--nw-accent-bright": "#a9c8ff",
      "--nw-accent-deep": "#0d2350",
      "--nw-accent-glow": "rgba(79,141,255,0.32)",
      "--nw-accent-glow-soft": "rgba(79,141,255,0.14)",
      "--nw-accent-line": "rgba(79,141,255,0.34)",
      "--nw-accent-on-deep": "#9cc2ff",
      "--nw-accent-soft": "rgba(79,141,255,0.16)",
      "--nw-accent-solid": "#2f6bff",
      "--nw-accent-solid-hover": "#4f8dff",
    },
    light: {
      "--nw-accent": "#1d4ed8",
      "--nw-accent-bright": "#2563eb",
      "--nw-accent-deep": "#0d2a5c",
      "--nw-accent-glow": "rgba(37,99,235,0.3)",
      "--nw-accent-glow-soft": "rgba(37,99,235,0.12)",
      "--nw-accent-line": "#c3d7ff",
      "--nw-accent-on-deep": "#8db8ff",
      "--nw-accent-soft": "#e8f0ff",
      "--nw-accent-solid": "#2563eb",
      "--nw-accent-solid-hover": "#1d4ed8",
    },
  },
  cyan: {
    dark: {
      "--nw-accent": "#4fd6e8",
      "--nw-accent-bright": "#8ae8f5",
      "--nw-accent-deep": "#062f3b",
      "--nw-accent-glow": "rgba(34,211,238,0.32)",
      "--nw-accent-glow-soft": "rgba(34,211,238,0.14)",
      "--nw-accent-line": "rgba(34,211,238,0.35)",
      "--nw-accent-on-deep": "#7fe6f4",
      "--nw-accent-soft": "rgba(8,145,178,0.18)",
      "--nw-accent-solid": "#0891b2",
      "--nw-accent-solid-hover": "#22b6d4",
    },
    light: {
      "--nw-accent": "#0e7490",
      "--nw-accent-bright": "#0891b2",
      "--nw-accent-deep": "#083a47",
      "--nw-accent-glow": "rgba(8,145,178,0.3)",
      "--nw-accent-glow-soft": "rgba(8,145,178,0.12)",
      "--nw-accent-line": "#b5e8f2",
      "--nw-accent-on-deep": "#63dbee",
      "--nw-accent-soft": "#e0f7fb",
      "--nw-accent-solid": "#0891b2",
      "--nw-accent-solid-hover": "#0e7490",
    },
  },
  emerald: {
    dark: {
      "--nw-accent": "#4ad6a6",
      "--nw-accent-bright": "#86efc4",
      "--nw-accent-deep": "#072f22",
      "--nw-accent-glow": "rgba(52,211,153,0.3)",
      "--nw-accent-glow-soft": "rgba(52,211,153,0.13)",
      "--nw-accent-line": "rgba(52,211,153,0.32)",
      "--nw-accent-on-deep": "#7ce9c0",
      "--nw-accent-soft": "rgba(15,159,110,0.16)",
      "--nw-accent-solid": "#0f9f6e",
      "--nw-accent-solid-hover": "#22c48b",
    },
    light: {
      "--nw-accent": "#0b7a55",
      "--nw-accent-bright": "#0f9f6e",
      "--nw-accent-deep": "#083b2a",
      "--nw-accent-glow": "rgba(15,159,110,0.28)",
      "--nw-accent-glow-soft": "rgba(15,159,110,0.11)",
      "--nw-accent-line": "#b8ebd9",
      "--nw-accent-on-deep": "#6fe0b5",
      "--nw-accent-soft": "#e3f8f0",
      "--nw-accent-solid": "#0f9f6e",
      "--nw-accent-solid-hover": "#0b7a55",
    },
  },
  violet: {
    dark: {
      "--nw-accent": "#b79aff",
      "--nw-accent-bright": "#d3c4ff",
      "--nw-accent-deep": "#24104d",
      "--nw-accent-glow": "rgba(167,139,250,0.32)",
      "--nw-accent-glow-soft": "rgba(167,139,250,0.14)",
      "--nw-accent-line": "rgba(167,139,250,0.35)",
      "--nw-accent-on-deep": "#c9b2ff",
      "--nw-accent-soft": "rgba(124,58,237,0.18)",
      "--nw-accent-solid": "#7c3aed",
      "--nw-accent-solid-hover": "#9461ff",
    },
    light: {
      "--nw-accent": "#6d28d9",
      "--nw-accent-bright": "#7c3aed",
      "--nw-accent-deep": "#2a1358",
      "--nw-accent-glow": "rgba(124,58,237,0.3)",
      "--nw-accent-glow-soft": "rgba(124,58,237,0.12)",
      "--nw-accent-line": "#ded0ff",
      "--nw-accent-on-deep": "#b79aff",
      "--nw-accent-soft": "#f1eaff",
      "--nw-accent-solid": "#7c3aed",
      "--nw-accent-solid-hover": "#6d28d9",
    },
  },
};

/** Radii used by the mini-program (baseline §3.0, nine-step scale, in px). */
export const NEWS_MP_RADII = {
  action: "5px",
  card: "10px",
  chip: "14px",
  detailPanel: "8px",
  hero: "10px",
  iconButton: "4px",
  input: "6px",
  kicker: "3px",
  pill: "18px",
  sheet: "8px 8px 0 0",
  thumbnail: "6px",
} as const;

export interface NewsMpThemeState {
  readonly accent: NewsMpAccent;
  readonly accentClass: string;
  readonly appearance: NewsMpAppearance;
  readonly theme: NewsMpTheme;
  readonly themeClass: string;
}

/** Persisted theme input, shaped like `NewsSettingsTheme` without the import. */
export interface NewsMpThemeInput {
  readonly accent: string;
  readonly appearance: string;
}

export function newsMpAccent(value: string | undefined): NewsMpAccent {
  return (NEWS_MP_ACCENTS as readonly string[]).includes(value ?? "")
    ? (value as NewsMpAccent)
    : "blue";
}

export function newsMpAppearance(value: string | undefined): NewsMpAppearance {
  return value === "dark" || value === "light" ? value : "system";
}

/** Resolves `system` against the platform appearance (baseline §1.4). */
export function resolveNewsMpTheme(
  appearance: NewsMpAppearance,
  systemPrefersDark: boolean,
): NewsMpTheme {
  if (appearance === "system") {
    return systemPrefersDark ? "dark" : "light";
  }
  return appearance;
}

export function newsMpThemeClass(theme: NewsMpTheme): string {
  return `nw-theme-${theme}`;
}

export function newsMpAccentClass(accent: NewsMpAccent): string {
  return `nw-accent-${accent}`;
}

/** Full page/tab-bar theme state used by the mini-program projection layer. */
export function resolveNewsMpThemeState(
  input: NewsMpThemeInput,
  systemPrefersDark: boolean,
): NewsMpThemeState {
  const accent = newsMpAccent(input.accent);
  const appearance = newsMpAppearance(input.appearance);
  const theme = resolveNewsMpTheme(appearance, systemPrefersDark);
  return {
    accent,
    accentClass: newsMpAccentClass(accent),
    appearance,
    theme,
    themeClass: newsMpThemeClass(theme),
  };
}

/** Window canvas colour behind the page (H5 `meta[theme-color]` analogue). */
export function newsMpCanvasColor(theme: NewsMpTheme): string {
  return theme === "dark"
    ? (NEWS_MP_DARK_TOKENS["--nw-bg"] ?? "#151517")
    : (NEWS_MP_LIGHT_TOKENS["--nw-bg"] ?? "#f3f6fc");
}
