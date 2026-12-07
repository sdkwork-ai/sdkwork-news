import {
  SdkworkSettingsStoreError,
  createSdkworkSettingsStorageKey,
  isSdkworkSettingsValue,
  type SdkworkSettingsQuery,
  type SdkworkSettingsResetRequest,
  type SdkworkSettingsScope,
  type SdkworkSettingsStorePort,
  type SdkworkSettingsStoreSnapshot,
  type SdkworkSettingsValue,
  type SdkworkSettingsWriteRequest,
  type SdkworkStorageLike,
} from "@sdkwork/settings-core";

import {
  NEWS_SETTINGS_IDS,
} from "./catalog.ts";
import type {
  NewsSettingsAccent,
  NewsSettingsAppearance,
  NewsSettingsSeed,
  NewsSettingsTheme,
} from "./types.ts";

export const NEWS_SETTINGS_APP_ID = "sdkwork-news";

export const NEWS_SETTINGS_SCOPE: SdkworkSettingsScope = "user";

export const NEWS_SETTINGS_NAMESPACE = "preferences";

/** Legacy account state keys that still carry user preferences. */
const LEGACY_STATE_KEYS: readonly string[] = [
  "sdkwork.news.account.local-state.demo.v1",
  "sdkwork.news.account.local-state.production.v1",
  "sdkwork.news.h5.account.local-state.demo.v1",
  "sdkwork.news.h5.account.local-state.production.v1",
];

interface StoredSettingsEnvelope {
  readonly schemaVersion: 1;
  readonly updatedAt: string;
  readonly values: Readonly<Record<string, SdkworkSettingsValue>>;
}

export interface NewsSettingsStoreOptions {
  readonly seed?: NewsSettingsSeed;
  readonly storage: SdkworkStorageLike;
  readonly legacyStorage?: SdkworkStorageLike;
}

export interface NewsSettingsQueryOptions {
  readonly namespace?: string;
  readonly scope?: SdkworkSettingsScope;
  readonly userId?: string;
}

export function createNewsSettingsQuery(
  options: NewsSettingsQueryOptions = {},
): SdkworkSettingsQuery {
  return {
    appId: NEWS_SETTINGS_APP_ID,
    namespace: options.namespace ?? NEWS_SETTINGS_NAMESPACE,
    scope: options.scope ?? NEWS_SETTINGS_SCOPE,
    ...(options.userId ? { userId: options.userId } : {}),
  };
}

/** Maps legacy account preferences onto the settings vocabulary. */
export function seedValuesFromPreferences(
  preferences: NewsSettingsSeed | undefined,
): Record<string, SdkworkSettingsValue> {
  const values: Record<string, SdkworkSettingsValue> = {};
  if (!preferences) {
    return values;
  }
  if (preferences.appearance) {
    values[NEWS_SETTINGS_IDS.appearanceTheme] = preferences.appearance;
  }
  if (preferences.accent) {
    values[NEWS_SETTINGS_IDS.appearanceAccent] = preferences.accent;
  }
  if (preferences.language) {
    values[NEWS_SETTINGS_IDS.languageLocale] = preferences.language;
  }
  if (typeof preferences.autoSummary === "boolean") {
    values[NEWS_SETTINGS_IDS.readingAutoSummary] = preferences.autoSummary;
  }
  if (preferences.notifications) {
    if (typeof preferences.notifications.enabled === "boolean") {
      values[NEWS_SETTINGS_IDS.notificationsEnabled] = preferences.notifications.enabled;
    }
    if (typeof preferences.notifications.breakingNews === "boolean") {
      values[NEWS_SETTINGS_IDS.notificationsBreaking] = preferences.notifications.breakingNews;
    }
    if (typeof preferences.notifications.agentDigests === "boolean") {
      values[NEWS_SETTINGS_IDS.notificationsAgentDigests] = preferences.notifications.agentDigests;
    }
    if (typeof preferences.notifications.quietHours === "boolean") {
      values[NEWS_SETTINGS_IDS.notificationsQuietHours] = preferences.notifications.quietHours;
    }
  }
  if (typeof preferences.offlineWifiOnly === "boolean") {
    values[NEWS_SETTINGS_IDS.storageWifiOnly] = preferences.offlineWifiOnly;
  }
  if (preferences.privacy) {
    if (typeof preferences.privacy.personalizedNews === "boolean") {
      values[NEWS_SETTINGS_IDS.privacyPersonalization] = preferences.privacy.personalizedNews;
    }
    if (typeof preferences.privacy.analytics === "boolean") {
      values[NEWS_SETTINGS_IDS.privacyAnalytics] = preferences.privacy.analytics;
    }
    if (typeof preferences.privacy.agentLearning === "boolean") {
      values[NEWS_SETTINGS_IDS.privacyAgentLearning] = preferences.privacy.agentLearning;
    }
  }
  return values;
}

/** Reads the newest persisted snapshot, falling back to the legacy seed. */
export function readNewsSettingsValues(
  storage: SdkworkStorageLike,
  seed?: NewsSettingsSeed,
  legacyStorage?: SdkworkStorageLike,
): Readonly<Record<string, SdkworkSettingsValue>> {
  const envelope = readEnvelope(storage, createNewsSettingsQuery());
  if (envelope) {
    return envelope.values;
  }
  return Object.freeze(seedValuesFromPreferences(
    seed ?? readLegacyPreferences(legacyStorage ?? storage),
  ));
}

/** Resolves the theme a persisted snapshot or legacy seed paints. */
export function readNewsSettingsTheme(
  storage: SdkworkStorageLike,
  seed?: NewsSettingsSeed,
  legacyStorage?: SdkworkStorageLike,
): NewsSettingsTheme {
  return resolveNewsThemeFromValues(
    readNewsSettingsValues(storage, seed, legacyStorage),
  );
}

export function resolveNewsThemeFromValues(
  values: Readonly<Record<string, SdkworkSettingsValue>>,
): NewsSettingsTheme {
  const appearanceValue = values[NEWS_SETTINGS_IDS.appearanceTheme];
  const accentValue = values[NEWS_SETTINGS_IDS.appearanceAccent];
  return {
    appearance: readAppearance(appearanceValue),
    accent: readAccent(accentValue),
  };
}

/**
 * Local-first settings store. Generated-SDK adapters can replace it by
 * implementing the same port; the renderer never knows the difference.
 */
export class NewsSettingsLocalStore implements SdkworkSettingsStorePort {
  readonly #legacyStorage: SdkworkStorageLike;
  readonly #seed: NewsSettingsSeed | undefined;
  readonly #storage: SdkworkStorageLike;

  constructor(options: NewsSettingsStoreOptions) {
    this.#storage = options.storage;
    this.#legacyStorage = options.legacyStorage ?? options.storage;
    this.#seed = options.seed;
  }

  async load(
    query: SdkworkSettingsQuery,
    signal?: AbortSignal,
  ): Promise<SdkworkSettingsStoreSnapshot | null> {
    signal?.throwIfAborted();
    const envelope = readEnvelope(this.#storage, query);
    if (envelope) {
      return { updatedAt: envelope.updatedAt, values: envelope.values };
    }
    const seed = seedValuesFromPreferences(
      this.#seed ?? readLegacyPreferences(this.#legacyStorage),
    );
    if (Object.keys(seed).length === 0) {
      return null;
    }
    return { values: Object.freeze(seed) };
  }

  async reset(request: SdkworkSettingsResetRequest): Promise<void> {
    const key = createSdkworkSettingsStorageKey(request.query);
    try {
      if (!request.settingIds) {
        this.#storage.removeItem(key);
        return;
      }
      const current = readEnvelope(this.#storage, request.query);
      if (!current) {
        return;
      }
      const values = { ...current.values };
      for (const settingId of request.settingIds) {
        delete values[settingId];
      }
      this.#write(request.query, values);
    } catch (cause) {
      throw storageError(cause);
    }
  }

  async save(
    request: SdkworkSettingsWriteRequest,
  ): Promise<SdkworkSettingsStoreSnapshot> {
    try {
      const updatedAt = this.#write(request.query, request.values);
      return { updatedAt, values: freezeValues(request.values) };
    } catch (cause) {
      throw storageError(cause);
    }
  }

  #write(
    query: SdkworkSettingsQuery,
    values: Readonly<Record<string, SdkworkSettingsValue>>,
  ): string {
    const updatedAt = new Date().toISOString();
    this.#storage.setItem(
      createSdkworkSettingsStorageKey(query),
      JSON.stringify({
        schemaVersion: 1,
        updatedAt,
        values,
      } satisfies StoredSettingsEnvelope),
    );
    return updatedAt;
  }
}

export function createNewsSettingsStore(
  options: NewsSettingsStoreOptions,
): NewsSettingsLocalStore {
  return new NewsSettingsLocalStore(options);
}

/** Reads legacy News account preferences (demo first, then production). */
export function readLegacyPreferences(
  storage: SdkworkStorageLike,
): NewsSettingsSeed | undefined {
  for (const key of LEGACY_STATE_KEYS) {
    let raw: string | null;
    try {
      raw = storage.getItem(key);
    } catch {
      return undefined;
    }
    if (!raw) {
      continue;
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") {
        continue;
      }
      return toSeed(parsed as Record<string, unknown>);
    } catch {
      continue;
    }
  }
  return undefined;
}

function toSeed(value: Record<string, unknown>): NewsSettingsSeed {
  const notifications = asRecord(value.notifications);
  const privacy = asRecord(value.privacy);
  return {
    accent: readAccent(value.accent),
    appearance: readAppearance(value.appearance),
    language: value.language === "en-US" ? "en-US" : "zh-CN",
    notifications: {
      agentDigests: asBoolean(notifications?.agentDigests),
      breakingNews: asBoolean(notifications?.breakingNews),
      enabled: asBoolean(notifications?.enabled),
      quietHours: asBoolean(notifications?.quietHours),
    },
    offlineWifiOnly: asBoolean(value.offlineWifiOnly),
    privacy: {
      agentLearning: asBoolean(privacy?.agentLearning),
      analytics: asBoolean(privacy?.analytics),
      personalizedNews: asBoolean(privacy?.personalizedNews),
    },
  };
}

function readEnvelope(
  storage: SdkworkStorageLike,
  query: SdkworkSettingsQuery,
): StoredSettingsEnvelope | undefined {
  let raw: string | null;
  try {
    raw = storage.getItem(createSdkworkSettingsStorageKey(query));
  } catch (cause) {
    throw storageError(cause);
  }
  if (!raw) {
    return undefined;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (cause) {
    throw new SdkworkSettingsStoreError(
      "invalid-payload",
      "SDKWork News settings payload is not valid JSON",
      { cause },
    );
  }
  if (!isEnvelope(parsed)) {
    return undefined;
  }
  return parsed;
}

function isEnvelope(value: unknown): value is StoredSettingsEnvelope {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Partial<StoredSettingsEnvelope>;
  if (candidate.schemaVersion !== 1 || !candidate.values) {
    return false;
  }
  return Object.values(candidate.values).every(isSdkworkSettingsValue);
}

function freezeValues(
  values: Readonly<Record<string, SdkworkSettingsValue>>,
): Readonly<Record<string, SdkworkSettingsValue>> {
  const stored: Record<string, SdkworkSettingsValue> = {};
  for (const [key, value] of Object.entries(values)) {
    if (isSdkworkSettingsValue(value)) {
      stored[key] = value;
    }
  }
  return Object.freeze(stored);
}

function storageError(cause: unknown): SdkworkSettingsStoreError {
  if (cause instanceof SdkworkSettingsStoreError) {
    return cause;
  }
  return new SdkworkSettingsStoreError(
    "storage-unavailable",
    "SDKWork News settings storage is unavailable",
    { cause },
  );
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object"
    ? value as Record<string, unknown>
    : undefined;
}

function asBoolean(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

function readAppearance(value: unknown): NewsSettingsAppearance {
  return value === "dark" || value === "light" ? value : "system";
}

function readAccent(value: unknown): NewsSettingsAccent {
  return value === "amber"
    || value === "cyan"
    || value === "emerald"
    || value === "violet"
    ? value
    : "blue";
}
