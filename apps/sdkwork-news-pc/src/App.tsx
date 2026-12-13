import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import {
  NewsPcAccount,
  writeNewsPcTheme,
  type NewsPcAccountStorage,
  type NewsPcTheme,
} from "@sdkwork/news-pc-account";
import { NewsPcAiStore } from "@sdkwork/news-pc-ai-store";
import { NewsPcAssistant } from "@sdkwork/news-pc-assistant";
import {
  NewsPcNews,
  type NewsPcShareInput,
} from "@sdkwork/news-pc-news";
import {
  NewsPcWorkspaceShell,
  resolveNewsPcShellMessages,
  type NewsPcWorkspaceTab,
} from "@sdkwork/news-pc-workspace-shell";
import {
  createNewsLocaleRuntime,
  type NewsLanguageChangeContext,
} from "@sdkwork/news-settings";
import type { NewsAgentService } from "@sdkwork/news-agent-service";
import type { NewsAccountService } from "@sdkwork/news-account-service";
import type { AiStoreService } from "@sdkwork/news-ai-store-service";
import type { NewsCommentsService } from "@sdkwork/news-comments-service";
import type { NewsFeedService } from "@sdkwork/news-feed-service";
import { readPcLocaleStorage } from "./bootstrap/locale";
import { applyPcTheme, readInitialPcTheme } from "./theme";

const TAB_HASHES: Record<NewsPcWorkspaceTab, string> = {
  account: "account",
  assistant: "assistant",
  news: "news",
  store: "ai-store",
};

function resolveInitialTab(): NewsPcWorkspaceTab {
  const hash = window.location.hash.replace(/^#\/?/u, "");
  return (Object.entries(TAB_HASHES).find(([, value]) => value === hash)?.[0] as NewsPcWorkspaceTab | undefined)
    ?? "news";
}

export interface NewsPcAppProps {
  accountDemoMode: boolean;
  accountService?: NewsAccountService;
  accountStorage?: NewsPcAccountStorage;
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
}: NewsPcAppProps) {
  const [localeRuntime] = useState(() => createNewsLocaleRuntime({
    initialLocale,
    search: window.location.search,
    storage: accountStorage ?? readPcLocaleStorage(),
  }));
  const locale = useSyncExternalStore(
    localeRuntime.subscribe,
    localeRuntime.getSnapshot,
  ).locale;
  const [activeTab, setActiveTab] = useState<NewsPcWorkspaceTab>(resolveInitialTab);
  const [theme, setTheme] = useState<NewsPcTheme>(() => readInitialPcTheme(accountStorage));

  useEffect(() => {
    window.location.hash = `/${TAB_HASHES[activeTab]}`;
  }, [activeTab]);

  useEffect(() => {
    document.title = resolveNewsPcShellMessages(locale).boot.title;
  }, [locale]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => applyPcTheme(theme);
    apply();
    if (theme.appearance === "system") {
      media.addEventListener("change", apply);
      return () => media.removeEventListener("change", apply);
    }
    return undefined;
  }, [theme]);

  const handleThemeChange = useCallback((next: NewsPcTheme) => {
    setTheme(next);
    writeNewsPcTheme(accountStorage ?? window.localStorage, next);
  }, [accountStorage]);

  const handleLanguageChange = useCallback((
    next: string,
    context: NewsLanguageChangeContext,
  ) => {
    localeRuntime.setLocale(next, { explicit: context.explicit });
  }, [localeRuntime]);

  return (
    <NewsPcWorkspaceShell activeTab={activeTab} locale={locale} onTabChange={setActiveTab}>
      {activeTab === "assistant" && (
        <NewsPcAssistant demoMode={assistantDemoMode} service={agentService} />
      )}
      {activeTab === "news" && (
        <NewsPcNews
          commentsService={commentsService}
          demoMode={newsDemoMode}
          service={newsService}
          shareArticle={shareNewsArticle}
        />
      )}
      {activeTab === "store" && (
        <NewsPcAiStore demoMode={aiStoreDemoMode} service={aiStoreService} />
      )}
      {activeTab === "account" && (
        <NewsPcAccount
          demoMode={accountDemoMode}
          locale={locale}
          onLanguageChange={handleLanguageChange}
          onThemeChange={handleThemeChange}
          service={accountService}
          storage={accountStorage}
        />
      )}
    </NewsPcWorkspaceShell>
  );
}

async function shareNewsArticle(input: NewsPcShareInput): Promise<void> {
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
