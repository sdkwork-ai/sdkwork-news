/**
 * News-owned vocabulary layered on the framework-neutral appbase settings
 * center. Renderers never import these types; platform packages map them onto
 * their own theme systems.
 */

export type NewsSettingsAppearance = "dark" | "light" | "system";

export type NewsSettingsAccent =
  | "amber"
  | "blue"
  | "cyan"
  | "emerald"
  | "violet";

export type NewsSettingsLanguage = "en-US" | "zh-CN";

export type NewsSettingsFontSize = "small" | "medium" | "large";

export interface NewsSettingsTheme {
  readonly accent: NewsSettingsAccent;
  readonly appearance: NewsSettingsAppearance;
}

/** Preference fields migrated from the legacy account local state. */
export interface NewsSettingsLegacyPreferences {
  readonly accent?: NewsSettingsAccent;
  readonly appearance?: NewsSettingsAppearance;
  readonly language?: NewsSettingsLanguage;
  readonly notifications?: {
    readonly agentDigests?: boolean;
    readonly breakingNews?: boolean;
    readonly enabled?: boolean;
    readonly quietHours?: boolean;
  };
  readonly offlineWifiOnly?: boolean;
  readonly privacy?: {
    readonly agentLearning?: boolean;
    readonly analytics?: boolean;
    readonly personalizedNews?: boolean;
  };
}

/** Values used when no persisted settings snapshot exists yet. */
export interface NewsSettingsSeed extends NewsSettingsLegacyPreferences {
  readonly autoSummary?: boolean;
}
