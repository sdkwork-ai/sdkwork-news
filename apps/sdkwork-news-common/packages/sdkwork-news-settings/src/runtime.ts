import {
  createSdkworkSettingsRuntime,
  type SdkworkSettingsEvent,
  type SdkworkSettingsPlatform,
  type SdkworkSettingsRuntime,
  type SdkworkSettingsValue,
  type SdkworkStorageLike,
} from "@sdkwork/settings-core";

import {
  createNewsSettingsCatalog,
  NEWS_SETTINGS_IDS,
  type CreateNewsSettingsCatalogOptions,
} from "./catalog.ts";
import { createNewsSettingsMessages } from "./messages.ts";
import {
  createNewsSettingsQuery,
  createNewsSettingsStore,
  readNewsSettingsFontSize,
  readNewsSettingsTheme,
  resolveNewsFontSizeFromValues,
  resolveNewsThemeFromValues,
  type NewsSettingsLocalStore,
  type NewsSettingsQueryOptions,
  type NewsSettingsStoreOptions,
} from "./store.ts";
import type {
  NewsSettingsFontSize,
  NewsSettingsSeed,
  NewsSettingsTheme,
} from "./types.ts";

export interface NewsSettingsRuntimeOptions {
  readonly catalogOptions?: CreateNewsSettingsCatalogOptions;
  readonly initialValues?: Readonly<Record<string, SdkworkSettingsValue>>;
  readonly locale?: string;
  /**
   * Called when the visitor changes the language setting.
   *
   * `explicit` is always `true`: a language value only reaches this callback
   * when the setting itself changed, which is the visitor's explicit pick.
   * Auto-detected locales never become an explicit pick.
   */
  readonly onFontSizeChange?: (fontSize: NewsSettingsFontSize) => void;
  readonly onLanguageChange?: (
    locale: string,
    context: NewsLanguageChangeContext,
  ) => void;
  readonly onThemeChange?: (theme: NewsSettingsTheme) => void;
  readonly platform: SdkworkSettingsPlatform;
  readonly query?: NewsSettingsQueryOptions;
  readonly seed?: NewsSettingsSeed;
  readonly storage: SdkworkStorageLike;
  readonly legacyStorage?: SdkworkStorageLike;
}

export interface NewsLanguageChangeContext {
  readonly explicit: boolean;
}

export interface NewsSettingsRuntimeBundle {
  readonly catalog: ReturnType<typeof createNewsSettingsCatalog>;
  readonly messages: ReturnType<typeof createNewsSettingsMessages>;
  readonly runtime: SdkworkSettingsRuntime;
  readonly store: NewsSettingsLocalStore;
  dispose(): void;
}

/**
 * Creates the News settings runtime: catalog, messages, local store, and the
 * framework-neutral runtime. Platform renderers consume the runtime; the
 * application owns the side effects (theme, locale, navigation).
 */
export function createNewsSettingsRuntime(
  options: NewsSettingsRuntimeOptions,
): NewsSettingsRuntimeBundle {
  const catalog = createNewsSettingsCatalog(options.catalogOptions);
  const messages = createNewsSettingsMessages(options.locale);
  const query = createNewsSettingsQuery(options.query);
  const storeOptions: NewsSettingsStoreOptions = {
    seed: options.seed,
    storage: options.storage,
    ...(options.legacyStorage ? { legacyStorage: options.legacyStorage } : {}),
  };
  const store = createNewsSettingsStore(storeOptions);
  const initialTheme = readNewsSettingsTheme(
    options.storage,
    options.seed,
    options.legacyStorage,
  );
  let lastTheme: NewsSettingsTheme = initialTheme;
  let lastFontSize: NewsSettingsFontSize = readNewsSettingsFontSize(
    options.storage,
    options.seed,
    options.legacyStorage,
  );

  const runtime = createSdkworkSettingsRuntime({
    catalog,
    initialValues: options.initialValues,
    onEvent: (event) => {
      applySideEffects(event);
    },
    query,
    store,
  });

  function applySideEffects(event: SdkworkSettingsEvent): void {
    const values = event.type === "changed"
      ? event.change.values
      : event.type === "loaded" || event.type === "saved"
        ? event.values
        : undefined;
    if (!values) {
      return;
    }
    const theme = resolveNewsThemeFromValues(values);
    if (
      theme.appearance !== lastTheme.appearance
      || theme.accent !== lastTheme.accent
    ) {
      lastTheme = theme;
      options.onThemeChange?.(theme);
    }
    const fontSize = resolveNewsFontSizeFromValues(values);
    if (fontSize !== lastFontSize) {
      lastFontSize = fontSize;
      options.onFontSizeChange?.(fontSize);
    }
    if (
      event.type !== "changed"
      || !event.change.changedSettingIds.includes(NEWS_SETTINGS_IDS.languageLocale)
    ) {
      return;
    }
    const locale = event.change.values[NEWS_SETTINGS_IDS.languageLocale];
    if (typeof locale === "string") {
      options.onLanguageChange?.(locale, { explicit: true });
    }
  }

  return {
    catalog,
    dispose: () => runtime.destroy(),
    messages,
    runtime,
    store,
  };
}
