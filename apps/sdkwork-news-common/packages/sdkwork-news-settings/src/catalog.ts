import {
  createDefaultSdkworkSettingsCatalog,
  type SdkworkSettingsCatalog,
  type SdkworkSettingsGroupDefinition,
  type SdkworkSettingsSectionDefinition,
  type SdkworkSettingDefinition,
  type SdkworkSettingOption,
} from "@sdkwork/settings-core";

/** Stable setting identifiers owned by the News application. */
export const NEWS_SETTINGS_IDS = {
  aboutPrivacyPolicy: "about.privacy-policy",
  aboutTerms: "about.terms",
  aboutVersion: "about.version",
  accountDevices: "news.account.devices",
  accountProfile: "account.profile",
  accountSecurity: "account.security",
  accountSignOut: "news.account.sign-out",
  accountSubscription: "news.account.subscription",
  accountUsage: "news.account.usage",
  appearanceAccent: "appearance.accent",
  appearanceFontSize: "appearance.font-size",
  appearanceTheme: "appearance.theme",
  languageLocale: "language.locale",
  notificationsAgentDigests: "news.notifications.agent-digests",
  notificationsBreaking: "news.notifications.breaking",
  notificationsEnabled: "notifications.enabled",
  notificationsQuietHours: "news.notifications.quiet-hours",
  privacyAgentLearning: "news.privacy.agent-learning",
  privacyAnalytics: "privacy.analytics",
  privacyPersonalization: "privacy.personalization",
  readingAutoSummary: "news.reading.auto-summary",
  storageClearCache: "storage.clear-cache",
  storageOfflineDownloads: "storage.offline-downloads",
  storageWifiOnly: "news.storage.wifi-only",
} as const;

export const NEWS_SETTINGS_SECTION_IDS = {
  membership: "news-membership",
  reading: "reading",
} as const;

export const NEWS_SETTINGS_GROUP_IDS = {
  reading: "reading",
} as const;

const ACCENT_OPTIONS: readonly SdkworkSettingOption[] = [
  {
    value: "blue",
    labelKey: "news.settings.appearance.accent.option.blue",
    keywords: ["科技蓝", "blue"],
  },
  {
    value: "cyan",
    labelKey: "news.settings.appearance.accent.option.cyan",
    keywords: ["青空蓝", "cyan"],
  },
  {
    value: "violet",
    labelKey: "news.settings.appearance.accent.option.violet",
    keywords: ["星云紫", "violet"],
  },
  {
    value: "emerald",
    labelKey: "news.settings.appearance.accent.option.emerald",
    keywords: ["极光绿", "emerald"],
  },
  {
    value: "amber",
    labelKey: "news.settings.appearance.accent.option.amber",
    keywords: ["晨曦橙", "amber"],
  },
];

const NEWS_GROUPS: readonly SdkworkSettingsGroupDefinition[] = [
  {
    id: NEWS_SETTINGS_GROUP_IDS.reading,
    icon: "book",
    order: 35,
    titleKey: "news.settings.group.reading.title",
    descriptionKey: "news.settings.group.reading.description",
  },
];

const NEWS_SECTIONS: readonly SdkworkSettingsSectionDefinition[] = [
  {
    id: NEWS_SETTINGS_SECTION_IDS.reading,
    groupId: NEWS_SETTINGS_GROUP_IDS.reading,
    icon: "book",
    order: 10,
    saveMode: "auto",
    titleKey: "news.settings.section.reading.title",
    descriptionKey: "news.settings.section.reading.description",
  },
  {
    id: NEWS_SETTINGS_SECTION_IDS.membership,
    groupId: "account",
    icon: "credit-card",
    order: 30,
    titleKey: "news.settings.section.membership.title",
    descriptionKey: "news.settings.section.membership.description",
  },
];

const NEWS_SETTINGS: readonly SdkworkSettingDefinition[] = [
  {
    id: NEWS_SETTINGS_IDS.appearanceAccent,
    sectionId: "appearance",
    kind: "select",
    scope: "user",
    defaultValue: "blue",
    order: 15,
    saveMode: "auto",
    titleKey: "news.settings.appearance.accent.title",
    descriptionKey: "news.settings.appearance.accent.description",
    keywords: ["主题色", "accent", "主题"],
    options: ACCENT_OPTIONS,
  },
  {
    id: NEWS_SETTINGS_IDS.readingAutoSummary,
    sectionId: NEWS_SETTINGS_SECTION_IDS.reading,
    kind: "toggle",
    scope: "user",
    defaultValue: true,
    order: 10,
    saveMode: "auto",
    titleKey: "news.settings.reading.auto-summary.title",
    descriptionKey: "news.settings.reading.auto-summary.description",
    keywords: ["摘要", "AI", "summary"],
  },
  {
    id: NEWS_SETTINGS_IDS.notificationsBreaking,
    sectionId: "notifications",
    kind: "toggle",
    scope: "user",
    defaultValue: true,
    order: 30,
    saveMode: "auto",
    titleKey: "news.settings.notifications.breaking.title",
    descriptionKey: "news.settings.notifications.breaking.description",
    enabled: (context) => context.values["notifications.enabled"] !== false,
  },
  {
    id: NEWS_SETTINGS_IDS.notificationsAgentDigests,
    sectionId: "notifications",
    kind: "toggle",
    scope: "user",
    defaultValue: true,
    order: 40,
    saveMode: "auto",
    titleKey: "news.settings.notifications.agent-digests.title",
    descriptionKey: "news.settings.notifications.agent-digests.description",
    enabled: (context) => context.values["notifications.enabled"] !== false,
  },
  {
    id: NEWS_SETTINGS_IDS.notificationsQuietHours,
    sectionId: "notifications",
    kind: "toggle",
    scope: "user",
    defaultValue: true,
    order: 50,
    saveMode: "auto",
    titleKey: "news.settings.notifications.quiet-hours.title",
    descriptionKey: "news.settings.notifications.quiet-hours.description",
    enabled: (context) => context.values["notifications.enabled"] !== false,
  },
  {
    id: NEWS_SETTINGS_IDS.privacyAgentLearning,
    sectionId: "privacy",
    kind: "toggle",
    scope: "user",
    defaultValue: true,
    order: 40,
    saveMode: "manual",
    titleKey: "news.settings.privacy.agent-learning.title",
    descriptionKey: "news.settings.privacy.agent-learning.description",
  },
  {
    id: NEWS_SETTINGS_IDS.storageWifiOnly,
    sectionId: "storage",
    kind: "toggle",
    scope: "user",
    defaultValue: true,
    order: 30,
    saveMode: "auto",
    titleKey: "news.settings.storage.wifi-only.title",
    descriptionKey: "news.settings.storage.wifi-only.description",
  },
  {
    id: NEWS_SETTINGS_IDS.accountDevices,
    sectionId: "account-security",
    kind: "action",
    scope: "user",
    defaultValue: null,
    order: 30,
    titleKey: "news.settings.account.devices.title",
    descriptionKey: "news.settings.account.devices.description",
    metadata: { action: "open-devices" },
  },
  {
    id: NEWS_SETTINGS_IDS.accountSignOut,
    sectionId: "account-security",
    kind: "action",
    scope: "user",
    defaultValue: null,
    order: 90,
    titleKey: "news.settings.account.sign-out.title",
    descriptionKey: "news.settings.account.sign-out.description",
    ui: { destructive: true },
    metadata: { action: "sign-out" },
  },
  {
    id: NEWS_SETTINGS_IDS.accountSubscription,
    sectionId: NEWS_SETTINGS_SECTION_IDS.membership,
    kind: "action",
    scope: "user",
    defaultValue: null,
    order: 10,
    titleKey: "news.settings.account.subscription.title",
    descriptionKey: "news.settings.account.subscription.description",
    metadata: { action: "open-subscription" },
  },
  {
    id: NEWS_SETTINGS_IDS.accountUsage,
    sectionId: NEWS_SETTINGS_SECTION_IDS.membership,
    kind: "action",
    scope: "user",
    defaultValue: null,
    order: 20,
    titleKey: "news.settings.account.usage.title",
    descriptionKey: "news.settings.account.usage.description",
    metadata: { action: "open-usage" },
  },
];

export interface CreateNewsSettingsCatalogOptions {
  readonly extraGroups?: readonly SdkworkSettingsGroupDefinition[];
  readonly extraSections?: readonly SdkworkSettingsSectionDefinition[];
  readonly extraSettings?: readonly SdkworkSettingDefinition[];
}

/**
 * Creates the News settings catalog: the reusable appbase baseline extended
 * with News groups, sections, and settings. Applications may add their own
 * extensions without forking the baseline.
 */
export function createNewsSettingsCatalog(
  options: CreateNewsSettingsCatalogOptions = {},
): SdkworkSettingsCatalog {
  const catalog = createDefaultSdkworkSettingsCatalog({
    extraGroups: [...NEWS_GROUPS, ...(options.extraGroups ?? [])],
    extraSections: [...NEWS_SECTIONS, ...(options.extraSections ?? [])],
    extraSettings: [...NEWS_SETTINGS, ...(options.extraSettings ?? [])],
  });

  return Object.freeze({
    ...catalog,
    defaults: Object.freeze({
      ...catalog.defaults,
      [NEWS_SETTINGS_IDS.aboutVersion]: "",
    }),
  });
}
