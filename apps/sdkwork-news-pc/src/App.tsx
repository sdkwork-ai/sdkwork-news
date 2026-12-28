import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type LazyExoticComponent,
  type ReactNode,
} from "react";
import type {
  NewsPcAccountProps,
  NewsPcAccountStorage,
} from "@sdkwork/news-pc-account";
import {
  writeNewsPcTheme,
  type NewsPcTheme,
} from "@sdkwork/news-pc-account/theme";
import type { NewsPcAiStoreProps } from "@sdkwork/news-pc-ai-store";
import type { NewsPcAssistantProps } from "@sdkwork/news-pc-assistant";
import type {
  NewsPcNewsProps,
  NewsPcShareInput,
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

/** Loads one named React component from a lazily imported route module. */
function lazyNamed<P extends object>(
  loader: () => Promise<Record<string, unknown>>,
  exportName: string,
): LazyExoticComponent<ComponentType<P>> {
  return lazy(async () => {
    const module = await loader();
    const component = module[exportName];
    if (!component) {
      throw new Error(`News PC route module is missing export ${exportName}.`);
    }
    return { default: component as ComponentType<P> };
  });
}

/*
 * Every workspace tab is a real dynamic import boundary so feature packages
 * stay out of the initial entry graph and are fetched only when opened
 * (APP_PERFORMANCE_ARCHITECTURE_SPEC.md section 3).
 */
const NewsPcNewsPage = lazyNamed<NewsPcNewsProps>(
  () => import("@sdkwork/news-pc-news"),
  "NewsPcNews",
);
const NewsPcAssistantPage = lazyNamed<NewsPcAssistantProps>(
  () => import("@sdkwork/news-pc-assistant"),
  "NewsPcAssistant",
);
const NewsPcAiStorePage = lazyNamed<NewsPcAiStoreProps>(
  () => import("@sdkwork/news-pc-ai-store"),
  "NewsPcAiStore",
);
const NewsPcAccountPage = lazyNamed<NewsPcAccountProps>(
  () => import("@sdkwork/news-pc-account"),
  "NewsPcAccount",
);

interface RouteErrorBoundaryProps {
  children: ReactNode;
  locale: string;
  onRetry?: () => void;
}

interface RouteErrorBoundaryState {
  failed: boolean;
  attempt: number;
}

class RouteErrorBoundary extends Component<
  RouteErrorBoundaryProps,
  RouteErrorBoundaryState
> {
  state: RouteErrorBoundaryState = { failed: false, attempt: 0 };

  static getDerivedStateFromError(): Partial<RouteErrorBoundaryState> {
    return { failed: true };
  }

  componentDidCatch(error: unknown): void {
    console.error("SDKWork News PC route failed to load.", error);
  }

  private readonly retry = () => {
    this.props.onRetry?.();
    this.setState((previous) => ({
      attempt: previous.attempt + 1,
      failed: false,
    }));
  };

  render(): ReactNode {
    if (this.state.failed) {
      return (
        <section className="news-route-fallback" role="alert">
          <p>
            {this.props.locale === "en-US"
              ? "This page could not be loaded."
              : "页面加载失败，请重试。"}
          </p>
          <button onClick={this.retry} type="button">
            {this.props.locale === "en-US" ? "Retry" : "重试"}
          </button>
        </section>
      );
    }
    return (
      <Suspense
        key={this.state.attempt}
        fallback={(
          <div className="news-route-fallback" role="status" aria-live="polite">
            {this.props.locale === "en-US" ? "Loading…" : "正在加载…"}
          </div>
        )}
      >
        {this.props.children}
      </Suspense>
    );
  }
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
      <RouteErrorBoundary key={activeTab} locale={locale}>
        {activeTab === "assistant" && (
          <NewsPcAssistantPage demoMode={assistantDemoMode} service={agentService} />
        )}
        {activeTab === "news" && (
          <NewsPcNewsPage
            commentsService={commentsService}
            demoMode={newsDemoMode}
            service={newsService}
            shareArticle={shareNewsArticle}
          />
        )}
        {activeTab === "store" && (
          <NewsPcAiStorePage demoMode={aiStoreDemoMode} service={aiStoreService} />
        )}
        {activeTab === "account" && (
          <NewsPcAccountPage
            demoMode={accountDemoMode}
            locale={locale}
            onLanguageChange={handleLanguageChange}
            onThemeChange={handleThemeChange}
            service={accountService}
            storage={accountStorage}
          />
        )}
      </RouteErrorBoundary>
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
