import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import {
  NewsH5Account,
  writeNewsH5Theme,
  type NewsH5AccountStorage,
  type NewsH5Theme,
} from "@sdkwork/news-h5-account";
import { NewsH5AiStore } from "@sdkwork/news-h5-ai-store";
import { NewsH5Assistant } from "@sdkwork/news-h5-assistant";
import {
  NewsH5News,
  type NewsShareInput,
} from "@sdkwork/news-h5-news";
import {
  NewsH5Shell,
  resolveNewsH5ShellMessages,
  type NewsH5Tab,
} from "@sdkwork/news-h5-shell";
import {
  createNewsLocaleRuntime,
  type NewsLanguageChangeContext,
} from "@sdkwork/news-settings";
import type { NewsAgentService } from "@sdkwork/news-agent-service";
import type { NewsAccountService } from "@sdkwork/news-account-service";
import type { AiStoreService } from "@sdkwork/news-ai-store-service";
import type { NewsCommentsService } from "@sdkwork/news-comments-service";
import type { NewsFeedService } from "@sdkwork/news-feed-service";
import { readH5LocaleStorage } from "./bootstrap/locale";
import { applyH5Theme, readInitialH5Theme } from "./theme";

export interface NewsH5AppProps {
  accountDemoMode: boolean;
  accountService?: NewsAccountService;
  accountStorage?: NewsH5AccountStorage;
  agentService?: NewsAgentService;
  aiStoreDemoMode: boolean;
  aiStoreService?: AiStoreService;
  assistantDemoMode: boolean;
  commentsService?: NewsCommentsService;
  /** Locale resolved by the bootstrap; detection applies when omitted. */
  initialLocale?: string;
  newsDemoMode: boolean;
  newsService?: NewsFeedService;
}

export default function App({
  accountDemoMode,
  accountService,
  accountStorage,
  agentService,
  aiStoreDemoMode,
  aiStoreService,
  assistantDemoMode,
  commentsService,
  initialLocale,
  newsDemoMode,
  newsService,
}: NewsH5AppProps) {
  const [localeRuntime] = useState(() => createNewsLocaleRuntime({
    initialLocale,
    search: window.location.search,
    storage: accountStorage ?? readH5LocaleStorage(),
  }));
  const locale = useSyncExternalStore(
    localeRuntime.subscribe,
    localeRuntime.getSnapshot,
  ).locale;
  const [tab, setTab] = useState<NewsH5Tab>("news");
  const [secondaryPage, setSecondaryPage] = useState(false);
  const [theme, setTheme] = useState<NewsH5Theme>(() => readInitialH5Theme(accountStorage));
  const changeTab = (nextTab: NewsH5Tab) => {
    setTab(nextTab);
    setSecondaryPage(false);
  };
  useEffect(() => {
    document.title = resolveNewsH5ShellMessages(locale).boot.title;
  }, [locale]);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => applyH5Theme(theme);
    apply();
    if (theme.appearance === "system") {
      media.addEventListener("change", apply);
      return () => media.removeEventListener("change", apply);
    }
    return undefined;
  }, [theme]);
  const handleThemeChange = useCallback((next: NewsH5Theme) => {
    setTheme(next);
    writeNewsH5Theme(accountStorage ?? window.localStorage, next);
  }, [accountStorage]);
  const handleLanguageChange = useCallback((
    next: string,
    context: NewsLanguageChangeContext,
  ) => {
    localeRuntime.setLocale(next, { explicit: context.explicit });
  }, [localeRuntime]);

  return <NewsH5Shell activeTab={tab} locale={locale} onTabChange={changeTab} showTabBar={!secondaryPage}>
    {tab === "assistant" && (
      <NewsH5Assistant demoMode={assistantDemoMode} service={agentService} onSecondaryPageChange={setSecondaryPage} />
    )}
    {tab === "news" && (
      <NewsH5News
        commentsService={commentsService}
        demoMode={newsDemoMode}
        onSecondaryPageChange={setSecondaryPage}
        service={newsService}
        shareArticle={shareNewsArticle}
      />
    )}
    {tab === "store" && (
      <NewsH5AiStore
        demoMode={aiStoreDemoMode}
        onSecondaryPageChange={setSecondaryPage}
        service={aiStoreService}
      />
    )}
    {tab === "account" && (
      <NewsH5Account
        demoMode={accountDemoMode}
        locale={locale}
        onLanguageChange={handleLanguageChange}
        onSecondaryPageChange={setSecondaryPage}
        onThemeChange={handleThemeChange}
        service={accountService}
        storage={accountStorage}
      />
    )}
  </NewsH5Shell>;
}

async function shareNewsArticle(input: NewsShareInput): Promise<void> {
  const shareText = `${input.title}\n${input.text}\n${window.location.href}`;
  if (navigator.share) {
    await navigator.share({
      text: input.text,
      title: input.title,
      url: window.location.href,
    });
    return;
  }
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(shareText);
    return;
  }
  throw new Error("News sharing is unavailable in this browser.");
}
