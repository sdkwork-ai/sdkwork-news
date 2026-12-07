import {
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";

import type { NewsAccountStorage } from "@sdkwork/news-account-react";
import {
  createNewsSettingsRuntime,
  NEWS_SETTINGS_IDS,
  type NewsSettingsTheme,
} from "@sdkwork/news-settings";
import type {
  SdkworkSettingsSlotDefinition,
} from "@sdkwork/settings-core";
import {
  createSdkworkMobileSettingsSlotRegistry,
  SdkworkMobileSettingsProvider,
  SdkworkSettingsMobile,
  type SdkworkMobileSettingsActionHandler,
} from "@sdkwork/settings-mobile-react";
import "./settings-theme.css";

export interface NewsH5SettingsProps {
  /** Header actions rendered by the shared settings center. */
  readonly actions?: ReactNode;
  readonly locale?: string;
  /** Navigation intents emitted by action rows. */
  readonly onAction?: (action: string) => void;
  readonly onBack: () => void;
  readonly onLanguageChange?: (locale: string) => void;
  readonly onThemeChange?: (theme: NewsSettingsTheme) => void;
  /** Extra slot contributions layered on top of the appbase defaults. */
  readonly slotContributions?: readonly SdkworkSettingsSlotDefinition<ReactNode>[];
  readonly storage?: NewsAccountStorage;
  readonly version?: string;
}

/**
 * H5 settings page. Owns the News catalog, runtime, and store, then delegates
 * every pixel to the shared appbase mobile settings center so PC, H5, Flutter,
 * and mini-program stay on one contract.
 */
export function NewsH5Settings({
  actions,
  locale = "zh-CN",
  onAction,
  onBack,
  onLanguageChange,
  onThemeChange,
  slotContributions,
  storage,
  version,
}: NewsH5SettingsProps): ReactNode {
  const storageRef = useMemo(
    () => storage ?? createFallbackStorage(),
    [storage],
  );
  const callbacks = useRef({ onLanguageChange, onThemeChange });
  callbacks.current = { onLanguageChange, onThemeChange };

  const bundle = useMemo(
    () => createNewsSettingsRuntime({
      initialValues: version
        ? { [NEWS_SETTINGS_IDS.aboutVersion]: version }
        : undefined,
      locale,
      onLanguageChange: (next) => callbacks.current.onLanguageChange?.(next),
      onThemeChange: (next) => callbacks.current.onThemeChange?.(next),
      platform: "mobile-react",
      storage: storageRef,
    }),
    [locale, storageRef, version],
  );

  useEffect(() => {
    void bundle.runtime.load();
    return () => bundle.dispose();
  }, [bundle]);

  const slots = useMemo(
    () => createSdkworkMobileSettingsSlotRegistry(slotContributions ?? []),
    [slotContributions],
  );

  const handleAction: SdkworkMobileSettingsActionHandler = (settingId, setting) => {
    const action = typeof setting.metadata?.action === "string"
      ? setting.metadata.action
      : settingId;
    onAction?.(action);
  };

  return (
    <SdkworkMobileSettingsProvider
      catalog={bundle.catalog}
      locale={locale}
      messages={bundle.messages}
      onAction={handleAction}
      platform="mobile-react"
      runtime={bundle.runtime}
      slots={slots}
    >
      <SdkworkSettingsMobile
        actions={actions}
        onBack={onBack}
        showSearch
        title="设置"
      />
    </SdkworkMobileSettingsProvider>
  );
}

function createFallbackStorage(): NewsAccountStorage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    removeItem: (key) => {
      values.delete(key);
    },
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
}
