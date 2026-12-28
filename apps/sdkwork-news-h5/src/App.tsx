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
  NewsH5AccountProps,
  NewsH5AccountStorage,
} from "@sdkwork/news-h5-account";
import {
  writeNewsH5Theme,
  type NewsH5Theme,
} from "@sdkwork/news-h5-account/theme";
import type { NewsH5AiStoreProps } from "@sdkwork/news-h5-ai-store";
import type { NewsH5AssistantProps } from "@sdkwork/news-h5-assistant";
import type {
  NewsH5NewsProps,
  NewsShareInput,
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

/** Loads one named React component from a lazily imported route module. */
function lazyNamed<P extends object>(
  loader: () => Promise<Record<string, unknown>>,
  exportName: string,
): LazyExoticComponent<ComponentType<P>> {
  return lazy(async () => {
    const module = await loader();
    const component = module[exportName];
    if (!component) {
      throw new Error(`News H5 route module is missing export ${exportName}.`);
    }
    return { default: component as ComponentType<P> };
  });
}

/*
 * Every top-level tab is a real dynamic import boundary so feature packages
 * stay out of the initial entry graph and are fetched only when opened
 * (APP_PERFORMANCE_ARCHITECTURE_SPEC.md section 3).
 */
const NewsH5NewsPage = lazyNamed<NewsH5NewsProps>(
  () => import("@sdkwork/news-h5-news"),
  "NewsH5News",
);
const NewsH5AssistantPage = lazyNamed<NewsH5AssistantProps>(
  () => import("@sdkwork/news-h5-assistant"),
  "NewsH5Assistant",
);
const NewsH5AiStorePage = lazyNamed<NewsH5AiStoreProps>(
  () => import("@sdkwork/news-h5-ai-store"),
  "NewsH5AiStore",
);
const NewsH5AccountPage = lazyNamed<NewsH5AccountProps>(
  () => import("@sdkwork/news-h5-account"),
  "NewsH5Account",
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
    console.error("SDKWork News H5 route failed to load.", error);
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
    <RouteErrorBoundary key={tab} locale={locale}>
      {tab === "assistant" && (
        <NewsH5AssistantPage demoMode={assistantDemoMode} service={agentService} onSecondaryPageChange={setSecondaryPage} />
      )}
      {tab === "news" && (
        <NewsH5NewsPage
          commentsService={commentsService}
          demoMode={newsDemoMode}
          onSecondaryPageChange={setSecondaryPage}
          service={newsService}
          shareArticle={shareNewsArticle}
        />
      )}
      {tab === "store" && (
        <NewsH5AiStorePage
          demoMode={aiStoreDemoMode}
          onSecondaryPageChange={setSecondaryPage}
          service={aiStoreService}
        />
      )}
      {tab === "account" && (
        <NewsH5AccountPage
          demoMode={accountDemoMode}
          locale={locale}
          onLanguageChange={handleLanguageChange}
          onSecondaryPageChange={setSecondaryPage}
          onThemeChange={handleThemeChange}
          service={accountService}
          storage={accountStorage}
        />
      )}
    </RouteErrorBoundary>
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
