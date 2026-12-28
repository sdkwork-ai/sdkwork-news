import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type { NewsAccountStorage } from "@sdkwork/news-account-react";
import {
  createNewsSettingsRuntime,
  createNewsSettingsMessages,
  NEWS_SETTINGS_IDS,
  type NewsLanguageChangeContext,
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
  readonly onLanguageChange?: (
    locale: string,
    context: NewsLanguageChangeContext,
  ) => void;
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
  // The runtime is created once per storage: language changes must not rebuild
  // it, otherwise the settings navigation would reset on every language pick.
  const initialLocaleRef = useRef(locale);
  const messages = useMemo(() => createNewsSettingsMessages(locale), [locale]);

  const bundle = useMemo(
    () => createNewsSettingsRuntime({
      initialValues: {
        [NEWS_SETTINGS_IDS.languageLocale]: initialLocaleRef.current,
        ...(version ? { [NEWS_SETTINGS_IDS.aboutVersion]: version } : {}),
      },
      locale: initialLocaleRef.current,
      onFontSizeChange: (fontSize) => {
        if (typeof document !== "undefined") {
          document.documentElement.dataset.newsFontSize = fontSize;
        }
      },
      onLanguageChange: (next, context) =>
        callbacks.current.onLanguageChange?.(next, context),
      onThemeChange: (next) => callbacks.current.onThemeChange?.(next),
      platform: "mobile-react",
      storage: storageRef,
    }),
    [storageRef, version],
  );

  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    void bundle.runtime.load();
    return () => {
      bundle.dispose();
      if (noticeTimer.current !== undefined) {
        window.clearTimeout(noticeTimer.current);
      }
    };
  }, [bundle]);

  const showNotice = (message: string) => {
    setNotice(message);
    if (noticeTimer.current !== undefined) {
      window.clearTimeout(noticeTimer.current);
    }
    noticeTimer.current = window.setTimeout(() => setNotice(null), 2400);
  };

  const slots = useMemo(
    () => createSdkworkMobileSettingsSlotRegistry(slotContributions ?? []),
    [slotContributions],
  );

  const handleAction: SdkworkMobileSettingsActionHandler = (settingId, setting) => {
    const action = typeof setting.metadata?.action === "string"
      ? setting.metadata.action
      : settingId;
    if (action === "clear-cache") {
      clearBrowserNewsCaches();
      showNotice(locale === "en-US" ? "Cache cleared" : "缓存已清空");
    } else if (action === "reset-settings") {
      void bundle.runtime.reset().then(
        () => showNotice(locale === "en-US" ? "Settings restored to defaults" : "已恢复默认设置"),
        () => showNotice(locale === "en-US" ? "Could not restore settings" : "恢复默认设置失败"),
      );
    }
    onAction?.(action);
  };
  const pageTitle = messages.messages["news.settings.page.title"] ?? "设置";

  return (
    <>
      <SdkworkMobileSettingsProvider
        catalog={bundle.catalog}
        locale={locale}
        messages={messages}
        onAction={handleAction}
        platform="mobile-react"
        runtime={bundle.runtime}
        slots={slots}
      >
        <SdkworkSettingsMobile
          actions={actions}
          onBack={onBack}
          showSearch
          title={pageTitle}
        />
      </SdkworkMobileSettingsProvider>
      {notice && (
        <div className="news-settings-toast" role="status" aria-live="polite">
          {notice}
        </div>
      )}
    </>
  );
}

function clearBrowserNewsCaches(): void {
  if (typeof window === "undefined") {
    return;
  }
  for (const storage of [window.localStorage, window.sessionStorage]) {
    try {
      for (const key of Object.keys(storage)) {
        if (key.startsWith("sdkwork.news.cache.")) {
          storage.removeItem(key);
        }
      }
    } catch {
      // Storage can be unavailable in private browsing; feedback still renders.
    }
  }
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
