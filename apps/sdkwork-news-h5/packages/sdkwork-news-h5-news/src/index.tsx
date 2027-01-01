import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ArrowLeft,
  Bookmark,
  Clock3,
  Flame,
  Hash,
  Heart,
  LoaderCircle,
  RefreshCw,
  Search,
  Share2,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  TrendingUp,
  WifiOff,
} from "lucide-react";
import {
  useNewsArticleController,
  useNewsFeedController,
  type NewsFeedStatus,
} from "@sdkwork/news-feed-react";
import { useNewsEngagement } from "@sdkwork/news-comments-react";
import { NewsH5Comments } from "@sdkwork/news-h5-comments";
import type { NewsCommentsService } from "@sdkwork/news-comments-service";
import type {
  NewsArticle,
  NewsFeedChannel,
  NewsFeedItem,
  NewsFeedService,
} from "@sdkwork/news-feed-service";
import aiChipsImage from "../../../../sdkwork-news-common/assets/news/ai-chips.jpg";
import logisticsImage from "../../../../sdkwork-news-common/assets/news/logistics.jpg";
import marketsImage from "../../../../sdkwork-news-common/assets/news/markets.jpg";
import newsroomImage from "../../../../sdkwork-news-common/assets/news/newsroom.jpg";
import workspaceImage from "../../../../sdkwork-news-common/assets/news/workspace.jpg";
import "./styles.css";

export interface NewsH5NewsProps {
  commentsService?: NewsCommentsService;
  demoMode?: boolean;
  onSecondaryPageChange?: (value: boolean) => void;
  shareArticle?: (input: NewsShareInput) => Promise<void>;
  service?: NewsFeedService;
}

export interface NewsShareInput {
  text: string;
  title: string;
}

interface ViewNewsItem {
  authorName?: string;
  body?: string;
  categoryId: string;
  featured: boolean;
  id: string;
  image?: string;
  publishedAt?: string;
  publishedLabel?: string;
  readMinutes?: number;
  reason?: string;
  source?: string;
  summary: string;
  tags: readonly string[];
  title: string;
}

const FALLBACK_CHANNELS: readonly NewsFeedChannel[] = [
  { id: "headlines", title: "要闻" },
  { id: "technology", title: "科技" },
  { id: "finance", title: "财经" },
  { id: "business", title: "商业" },
  { id: "world", title: "国际" },
  { id: "policy", title: "政策" },
];

const TOPIC_SUGGESTIONS = [
  "AI Agent",
  "低空经济",
  "美联储",
  "供应链",
  "新能源",
] as const;

const NEWS_SEARCH_HASH = "#/news/search";
const EMPTY_PENDING_IDS: ReadonlySet<string> = new Set();

interface NewsSearchRoute {
  close(): void;
  initialQuery: string;
  isOpen: boolean;
  open(initialQuery?: string): void;
  rememberQuery(value: string): void;
}

function useNewsSearchRoute(
  onSecondaryPageChange?: (value: boolean) => void,
): NewsSearchRoute {
  const [isOpen, setIsOpen] = useState(
    () => window.location.hash === NEWS_SEARCH_HASH,
  );
  const [initialQuery, setInitialQuery] = useState("");
  const openedHistoryEntry = useRef(false);

  useEffect(() => {
    if (isOpen) {
      onSecondaryPageChange?.(true);
    }
  }, [isOpen, onSecondaryPageChange]);

  useEffect(() => {
    const handlePopState = () => {
      const nextOpen = window.location.hash === NEWS_SEARCH_HASH;
      setIsOpen(nextOpen);
      if (!nextOpen) {
        setInitialQuery("");
      }
      onSecondaryPageChange?.(nextOpen);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [onSecondaryPageChange]);

  return {
    close() {
      setIsOpen(false);
      setInitialQuery("");
      onSecondaryPageChange?.(false);
      if (window.location.hash !== NEWS_SEARCH_HASH) {
        return;
      }
      if (openedHistoryEntry.current) {
        openedHistoryEntry.current = false;
        window.history.back();
        return;
      }
      window.history.replaceState(
        window.history.state,
        "",
        `${window.location.pathname}${window.location.search}`,
      );
    },
    initialQuery,
    isOpen,
    open(nextInitialQuery = "") {
      setInitialQuery(nextInitialQuery.trim());
      if (window.location.hash !== NEWS_SEARCH_HASH) {
        openedHistoryEntry.current = true;
        window.history.pushState(
          { sdkworkNewsSearch: true },
          "",
          NEWS_SEARCH_HASH,
        );
      }
      setIsOpen(true);
      onSecondaryPageChange?.(true);
    },
    rememberQuery(value) {
      setInitialQuery(value.trim());
    },
  };
}

export function NewsH5News({
  commentsService,
  demoMode = false,
  onSecondaryPageChange,
  shareArticle,
  service,
}: NewsH5NewsProps) {
  if (demoMode) {
    return (
      <NewsH5Demo
        commentsService={commentsService}
        onSecondaryPageChange={onSecondaryPageChange}
        shareArticle={shareArticle}
      />
    );
  }
  return (
    <NewsH5Live
      commentsService={commentsService}
      onSecondaryPageChange={onSecondaryPageChange}
      service={service}
      shareArticle={shareArticle}
    />
  );
}

function NewsH5Live({
  commentsService,
  onSecondaryPageChange,
  service,
  shareArticle,
}: Omit<NewsH5NewsProps, "demoMode">) {
  const controller = useNewsFeedController(service);
  const searchRoute = useNewsSearchRoute(onSecondaryPageChange);
  const [selectedItemId, setSelectedItemId] = useState<string>();
  const [showRanking, setShowRanking] = useState(false);
  const articleController = useNewsArticleController(service, selectedItemId);
  const previousSearchOpen = useRef(searchRoute.isOpen);

  useEffect(() => {
    if (previousSearchOpen.current && !searchRoute.isOpen) {
      setSelectedItemId(undefined);
    }
    previousSearchOpen.current = searchRoute.isOpen;
  }, [searchRoute.isOpen]);

  const closeDetail = () => {
    setSelectedItemId(undefined);
    onSecondaryPageChange?.(searchRoute.isOpen);
  };
  const openArticle = (itemId: string) => {
    setSelectedItemId(itemId);
    onSecondaryPageChange?.(true);
  };

  if (selectedItemId) {
    if (articleController.status !== "ready" || !articleController.article) {
      return (
        <NewsDetailState
          onBack={closeDetail}
          onRetry={articleController.retry}
          status={articleController.status}
        />
      );
    }
    return (
      <NewsH5Detail
        commentsService={commentsService}
        feedbackError={articleController.feedbackError}
        feedbackMessage={articleController.feedbackMessage}
        feedbackPending={articleController.feedbackPending}
        item={toDetailView(articleController.article)}
        onBack={closeDetail}
        onOpenRelated={(itemId) => setSelectedItemId(itemId)}
        onShare={
          shareArticle
            ? async () => {
                await shareArticle({
                  text: articleController.article?.summary ?? "",
                  title: articleController.article?.title ?? "",
                });
                await articleController.recordShare();
              }
            : undefined
        }
        onSubmitFeedback={articleController.submitFeedback}
        relatedError={articleController.relatedError}
        relatedItems={articleController.relatedItems.map((item, index) =>
          toViewItem(item, index),
        )}
      />
    );
  }

  if (searchRoute.isOpen) {
    return (
      <NewsH5LiveSearch
        favoriteItemIds={controller.favoriteItemIds}
        favoritePendingItemIds={controller.favoritePendingItemIds}
        initialQuery={searchRoute.initialQuery}
        onBack={searchRoute.close}
        onOpenArticle={openArticle}
        onQueryChange={searchRoute.rememberQuery}
        onToggleFavorite={(itemId) => void controller.toggleFavorite(itemId)}
        service={service}
      />
    );
  }

  const channels = controller.channels.length > 0
    ? controller.channels
    : FALLBACK_CHANNELS;

  return (
    <NewsHome
      activeChannelId={controller.activeChannelId}
      canLoadMore={controller.canLoadMore}
      channels={channels}
      channelsError={controller.channelsError}
      favoriteItemIds={controller.favoriteItemIds}
      favoritePendingItemIds={controller.favoritePendingItemIds}
      items={controller.items.map((item, index) => toViewItem(item, index))}
      loadingMore={controller.loadingMore}
      mutationError={controller.mutationError}
      onLoadMore={() => void controller.loadMore()}
      onChannel={(channelId) => {
        setShowRanking(false);
        controller.selectChannel(channelId);
      }}
      onOpenArticle={openArticle}
      onOpenSearch={() => searchRoute.open()}
      onRetry={controller.retry}
      onSearch={(value) => searchRoute.open(value)}
      onShowRanking={() => setShowRanking(true)}
      onToggleFavorite={(itemId) => void controller.toggleFavorite(itemId)}
      showRanking={showRanking}
      status={controller.status}
      trending={controller.trendingItems.map((item, index) =>
        toViewItem(item, index),
      )}
      trendingError={controller.trendingError}
    />
  );
}

function NewsH5Demo({
  commentsService,
  onSecondaryPageChange,
  shareArticle,
}: Pick<
  NewsH5NewsProps,
  "commentsService" | "onSecondaryPageChange" | "shareArticle"
>) {
  const [category, setCategory] = useState("推荐");
  const [feedbackMessage, setFeedbackMessage] = useState<string>();
  const [saved, setSaved] = useState<ReadonlySet<string>>(() => new Set());
  const searchRoute = useNewsSearchRoute(onSecondaryPageChange);
  const [selectedItem, setSelectedItem] = useState<ViewNewsItem | null>(null);
  const [showRanking, setShowRanking] = useState(false);
  const previousSearchOpen = useRef(searchRoute.isOpen);

  useEffect(() => {
    if (previousSearchOpen.current && !searchRoute.isOpen) {
      setSelectedItem(null);
      setFeedbackMessage(undefined);
    }
    previousSearchOpen.current = searchRoute.isOpen;
  }, [searchRoute.isOpen]);

  const visibleItems = DEMO_ITEMS.filter(
    (item) => category === "推荐" || item.categoryId === category,
  );
  const showLead = category === "推荐" || category === "要闻";

  const closeDetail = () => {
    setSelectedItem(null);
    setFeedbackMessage(undefined);
    onSecondaryPageChange?.(searchRoute.isOpen);
  };

  if (selectedItem) {
    const relatedItems = [DEMO_LEAD, ...DEMO_ITEMS]
      .filter((item) => item.id !== selectedItem.id)
      .slice(0, 3);
    return (
      <NewsH5Detail
        commentsService={commentsService}
        feedbackMessage={feedbackMessage}
        item={selectedItem}
        onBack={closeDetail}
        onOpenRelated={(itemId) => {
          const item = [DEMO_LEAD, ...DEMO_ITEMS].find(
            (candidate) => candidate.id === itemId,
          );
          if (item) {
            setSelectedItem(item);
            setFeedbackMessage(undefined);
            onSecondaryPageChange?.(true);
          }
        }}
        onShare={
          shareArticle
            ? () =>
                shareArticle({
                  text: selectedItem.summary,
                  title: selectedItem.title,
                })
            : undefined
        }
        onSubmitFeedback={async (type) => {
          setFeedbackMessage(
            type === "more_like_this"
              ? "已记录，将推荐更多此类内容"
              : "已记录，将减少此类内容",
          );
        }}
        relatedItems={relatedItems}
      />
    );
  }

  if (searchRoute.isOpen) {
    return (
      <NewsH5DemoSearch
        favoriteItemIds={saved}
        initialQuery={searchRoute.initialQuery}
        onBack={searchRoute.close}
        onOpenArticle={(itemId) => {
          const item = [DEMO_LEAD, ...DEMO_ITEMS].find(
            (candidate) => candidate.id === itemId,
          );
          if (item) {
            setSelectedItem(item);
            setFeedbackMessage(undefined);
            onSecondaryPageChange?.(true);
          }
        }}
        onQueryChange={searchRoute.rememberQuery}
        onToggleFavorite={(itemId) =>
          setSaved((current) => withSetValue(current, itemId))}
      />
    );
  }

  return (
    <NewsHome
      activeChannelId={DEMO_CHANNELS.find(
        (channel) => channel.title === category,
      )?.id}
      channels={DEMO_CHANNELS}
      favoriteItemIds={saved}
      favoritePendingItemIds={new Set()}
      items={visibleItems}
      lead={showLead ? DEMO_LEAD : undefined}
      onChannel={(channelId) => {
        const next = DEMO_CHANNELS.find((channel) => channel.id === channelId);
        setCategory(next?.title ?? "推荐");
        setShowRanking(false);
      }}
      onOpenArticle={(itemId) => {
        const item = [DEMO_LEAD, ...DEMO_ITEMS].find(
          (candidate) => candidate.id === itemId,
        );
        if (item) {
          setSelectedItem(item);
          setFeedbackMessage(undefined);
          onSecondaryPageChange?.(true);
        }
      }}
      onOpenSearch={() => searchRoute.open()}
      onRetry={() => undefined}
      onSearch={(value) => searchRoute.open(value)}
      onShowRanking={() => setShowRanking(true)}
      onToggleFavorite={(itemId) =>
        setSaved((current) => withSetValue(current, itemId))}
      showRanking={showRanking}
      status="ready"
      trending={DEMO_TRENDING}
    />
  );
}

interface NewsHomeProps {
  activeChannelId?: string;
  canLoadMore?: boolean;
  channels: readonly NewsFeedChannel[];
  channelsError?: string;
  favoriteItemIds: ReadonlySet<string>;
  favoritePendingItemIds: ReadonlySet<string>;
  items: readonly ViewNewsItem[];
  lead?: ViewNewsItem;
  onChannel(channelId?: string): void;
  loadingMore?: boolean;
  mutationError?: string;
  onLoadMore?(): void;
  onOpenArticle(itemId: string): void;
  onOpenSearch(): void;
  onRetry(): void;
  onSearch(value: string): void;
  onShowRanking(): void;
  onToggleFavorite(itemId: string): void;
  showRanking: boolean;
  status: NewsFeedStatus;
  trending: readonly ViewNewsItem[];
  trendingError?: string;
}

function NewsHome({
  activeChannelId,
  canLoadMore = false,
  channels,
  channelsError,
  favoriteItemIds,
  favoritePendingItemIds,
  items,
  lead,
  loadingMore = false,
  mutationError,
  onChannel,
  onLoadMore,
  onOpenArticle,
  onOpenSearch,
  onRetry,
  onSearch,
  onShowRanking,
  onToggleFavorite,
  showRanking,
  status,
  trending,
  trendingError,
}: NewsHomeProps) {
  const hero = lead ?? (items.length > 1
    ? items.find((item) => item.featured) ?? items[0]
    : undefined);
  const rest = hero ? items.filter((item) => item.id !== hero.id) : items;
  const channelTitle = channels.find(
    (channel) => channel.id === activeChannelId,
  )?.title;
  const sectionTitle = channelTitle ? `${channelTitle}频道` : "最新动态";

  return (
    <div className="news-h5-home">
      <header className="news-h5-appbar">
        <div className="news-h5-brand" aria-label="SDKWork 头条">
          <span className="news-h5-brand__mark">头</span>
          <div>
            <strong>SDKWork 头条</strong>
            <small>{formatToday()}</small>
          </div>
        </div>
        <div className="news-h5-appbar__actions">
          <button
            aria-label="搜索新闻"
            className="news-h5-icon-button"
            onClick={onOpenSearch}
            type="button"
          >
            <Search size={20} />
          </button>
        </div>
      </header>

      <nav aria-label="新闻分类" className="news-h5-channels">
        <button
          aria-current={!showRanking && !activeChannelId ? "page" : undefined}
          className={!showRanking && !activeChannelId ? "is-active" : ""}
          onClick={() => onChannel(undefined)}
          type="button"
        >
          推荐
        </button>
        <button
          aria-current={showRanking ? "page" : undefined}
          className={showRanking ? "is-active" : ""}
          onClick={onShowRanking}
          type="button"
        >
          热榜
        </button>
        {channels.map((channel) => (
          <button
            aria-current={!showRanking && activeChannelId === channel.id ? "page" : undefined}
            className={!showRanking && activeChannelId === channel.id ? "is-active" : ""}
            key={channel.id}
            onClick={() => onChannel(channel.id)}
            type="button"
          >
            {channel.title}
          </button>
        ))}
      </nav>

      {channelsError && (
        <p className="news-h5-command-error" role="status">{channelsError}</p>
      )}

      <main>
        {mutationError && (
          <p className="news-h5-command-error" role="alert">{mutationError}</p>
        )}

        {showRanking ? (
          <>
            <NewsRanking items={trending.length > 0 ? trending : items} />
            {trendingError && (
              <p className="news-h5-command-error" role="status">{trendingError}</p>
            )}
          </>
        ) : (
          <>
            <NewsFeedState onRetry={onRetry} status={status} />

            {status === "ready" && hero && (
              <HeroStory item={hero} onOpen={() => onOpenArticle(hero.id)} />
            )}

            {status === "ready" && (
              <section className="news-h5-topics" aria-label="热门话题">
                {TOPIC_SUGGESTIONS.map((topic) => (
                  <button
                    key={topic}
                    onClick={() => onSearch(topic)}
                    type="button"
                  >
                    <Hash size={12} />{topic}
                  </button>
                ))}
              </section>
            )}

            {status === "ready" && (
              <div className="news-h5-section-heading">
                <div>
                  <h2>{sectionTitle}</h2>
                  <span><i />实时更新</span>
                </div>
                <small>{items.length > 0 ? `${items.length} 条` : ""}</small>
              </div>
            )}

            {status === "ready" && (
              <section className="news-h5-feed">
                {rest.map((item, index) => (
                  <ArticleCard
                    favorite={favoriteItemIds.has(item.id)}
                    favoritePending={favoritePendingItemIds.has(item.id)}
                    imageFirst={index === 0 && !hero}
                    item={item}
                    key={item.id}
                    onOpen={() => onOpenArticle(item.id)}
                    onToggleFavorite={() => onToggleFavorite(item.id)}
                  />
                ))}
              </section>
            )}
            {status === "ready" && (canLoadMore || loadingMore) && (
              <div className="news-h5-load-more">
                <button disabled={loadingMore} onClick={() => onLoadMore?.()} type="button">
                  {loadingMore ? "加载中…" : "加载更多"}
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

interface NewsH5SearchFavoriteProps {
  favoriteItemIds: ReadonlySet<string>;
  onToggleFavorite(itemId: string): void;
}

interface NewsH5LiveSearchFavoriteProps
  extends NewsH5SearchFavoriteProps {
  favoritePendingItemIds: ReadonlySet<string>;
}

interface NewsH5LiveSearchProps extends NewsH5LiveSearchFavoriteProps {
  initialQuery: string;
  onBack(): void;
  onOpenArticle(itemId: string): void;
  onQueryChange(value: string): void;
  service?: NewsFeedService;
}

function NewsH5LiveSearch({
  favoriteItemIds,
  favoritePendingItemIds,
  initialQuery,
  onBack,
  onOpenArticle,
  onQueryChange,
  onToggleFavorite,
  service,
}: NewsH5LiveSearchProps) {
  const [searchText, setSearchText] = useState(initialQuery);
  const [submittedQuery, setSubmittedQuery] = useState(initialQuery.trim());
  const submit = () => {
    const value = searchText.trim();
    onQueryChange(value);
    setSubmittedQuery(value);
  };
  const clear = () => {
    onQueryChange("");
    setSearchText("");
    setSubmittedQuery("");
  };

  return (
    <NewsH5SearchFrame
      inputValue={searchText}
      onBack={onBack}
      onInputChange={setSearchText}
      onSubmit={submit}
    >
      {submittedQuery ? (
        <NewsH5LiveSearchResults
          favoriteItemIds={favoriteItemIds}
          favoritePendingItemIds={favoritePendingItemIds}
          key={submittedQuery}
          onClear={clear}
          onOpenArticle={onOpenArticle}
          onToggleFavorite={onToggleFavorite}
          query={submittedQuery}
          service={service}
        />
      ) : (
        <NewsH5SearchSuggestions
          onSelect={(topic) => {
            onQueryChange(topic);
            setSearchText(topic);
            setSubmittedQuery(topic);
          }}
        />
      )}
    </NewsH5SearchFrame>
  );
}

interface NewsH5LiveSearchResultsProps
  extends NewsH5LiveSearchFavoriteProps {
  onClear(): void;
  onOpenArticle(itemId: string): void;
  query: string;
  service?: NewsFeedService;
}

function NewsH5LiveSearchResults({
  favoriteItemIds,
  favoritePendingItemIds,
  onClear,
  onOpenArticle,
  onToggleFavorite,
  query,
  service,
}: NewsH5LiveSearchResultsProps) {
  const controller = useNewsFeedController(service, query);
  return (
    <NewsH5SearchResults
      canLoadMore={controller.canLoadMore}
      favoriteItemIds={favoriteItemIds}
      favoritePendingItemIds={favoritePendingItemIds}
      items={controller.items.map((item, index) => toViewItem(item, index))}
      loadingMore={controller.loadingMore}
      mutationError={controller.mutationError}
      onClear={onClear}
      onLoadMore={() => void controller.loadMore()}
      onOpenArticle={onOpenArticle}
      onRetry={controller.retry}
      onToggleFavorite={onToggleFavorite}
      query={query}
      status={controller.status}
    />
  );
}

interface NewsH5DemoSearchProps extends NewsH5SearchFavoriteProps {
  initialQuery: string;
  onBack(): void;
  onOpenArticle(itemId: string): void;
  onQueryChange(value: string): void;
}

function NewsH5DemoSearch({
  favoriteItemIds,
  initialQuery,
  onBack,
  onOpenArticle,
  onQueryChange,
  onToggleFavorite,
}: NewsH5DemoSearchProps) {
  const [searchText, setSearchText] = useState(initialQuery);
  const [submittedQuery, setSubmittedQuery] = useState(initialQuery.trim());
  const normalizedQuery = submittedQuery.toLocaleLowerCase("zh-CN");
  const results = [DEMO_LEAD, ...DEMO_ITEMS].filter((item) =>
    [item.source, item.categoryId, item.summary, item.title]
      .filter((value): value is string => Boolean(value))
      .some((value) =>
        value.toLocaleLowerCase("zh-CN").includes(normalizedQuery)
      )
  );
  const clear = () => {
    onQueryChange("");
    setSearchText("");
    setSubmittedQuery("");
  };

  return (
    <NewsH5SearchFrame
      inputValue={searchText}
      onBack={onBack}
      onInputChange={setSearchText}
      onSubmit={() => {
        const value = searchText.trim();
        onQueryChange(value);
        setSubmittedQuery(value);
      }}
    >
      {submittedQuery ? (
        <NewsH5SearchResults
          favoriteItemIds={favoriteItemIds}
          favoritePendingItemIds={EMPTY_PENDING_IDS}
          items={results}
          onClear={clear}
          onOpenArticle={onOpenArticle}
          onRetry={() => undefined}
          onToggleFavorite={onToggleFavorite}
          query={submittedQuery}
          status={results.length > 0 ? "ready" : "empty"}
        />
      ) : (
        <NewsH5SearchSuggestions
          onSelect={(topic) => {
            onQueryChange(topic);
            setSearchText(topic);
            setSubmittedQuery(topic);
          }}
        />
      )}
    </NewsH5SearchFrame>
  );
}

function NewsH5SearchFrame({
  children,
  inputValue,
  onBack,
  onInputChange,
  onSubmit,
}: {
  children: ReactNode;
  inputValue: string;
  onBack(): void;
  onInputChange(value: string): void;
  onSubmit(): void;
}) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.currentTarget.querySelector<HTMLInputElement>("input")?.blur();
    onSubmit();
  };

  return (
    <div className="news-h5-search-page">
      <header className="news-h5-search-page__header">
        <button
          aria-label="返回新闻列表"
          className="news-h5-search-page__back"
          onClick={onBack}
          type="button"
        >
          <ArrowLeft size={20} />
        </button>
        <form className="news-h5-search" onSubmit={submit} role="search">
          <Search aria-hidden="true" size={17} />
          <input
            aria-label="搜索新闻"
            autoFocus
            onChange={(event) => onInputChange(event.target.value)}
            placeholder="搜索新闻、话题或来源"
            value={inputValue}
          />
          <button type="submit">搜索</button>
        </form>
      </header>
      {children}
    </div>
  );
}

function NewsH5SearchSuggestions({
  onSelect,
}: {
  onSelect(value: string): void;
}) {
  return (
    <main className="news-h5-search-suggestions">
      <h1>热门话题</h1>
      <section aria-label="热门话题" className="news-h5-topics">
        {TOPIC_SUGGESTIONS.map((topic) => (
          <button
            key={topic}
            onClick={() => onSelect(topic)}
            type="button"
          >
            <Hash size={12} />{topic}
          </button>
        ))}
      </section>
    </main>
  );
}

interface NewsH5SearchResultsProps extends NewsH5LiveSearchFavoriteProps {
  canLoadMore?: boolean;
  items: readonly ViewNewsItem[];
  loadingMore?: boolean;
  mutationError?: string;
  onClear(): void;
  onLoadMore?(): void;
  onOpenArticle(itemId: string): void;
  onRetry(): void;
  query: string;
  status: NewsFeedStatus;
}

function NewsH5SearchResults({
  canLoadMore = false,
  favoriteItemIds,
  favoritePendingItemIds,
  items,
  loadingMore = false,
  mutationError,
  onClear,
  onLoadMore,
  onOpenArticle,
  onRetry,
  onToggleFavorite,
  query,
  status,
}: NewsH5SearchResultsProps) {
  return (
    <main>
      <div className="news-h5-query">
        <span>“{query}”的搜索结果</span>
        <button aria-label="清除搜索" onClick={onClear} type="button">
          清除
        </button>
      </div>
      {mutationError && (
        <p className="news-h5-command-error" role="alert">{mutationError}</p>
      )}
      <NewsSearchState onRetry={onRetry} query={query} status={status} />
      {status === "ready" && (
        <div className="news-h5-section-heading">
          <div>
            <h2>“{query}”的结果</h2>
            <span><i />实时更新</span>
          </div>
          <small>{items.length} 条</small>
        </div>
      )}
      {status === "ready" && (
        <section className="news-h5-feed">
          {items.map((item, index) => (
            <ArticleCard
              favorite={favoriteItemIds.has(item.id)}
              favoritePending={favoritePendingItemIds.has(item.id)}
              imageFirst={index === 0}
              item={item}
              key={item.id}
              onOpen={() => onOpenArticle(item.id)}
              onToggleFavorite={() => onToggleFavorite(item.id)}
            />
          ))}
        </section>
      )}
      {status === "ready" && (canLoadMore || loadingMore) && (
        <div className="news-h5-load-more">
          <button
            disabled={loadingMore}
            onClick={() => onLoadMore?.()}
            type="button"
          >
            {loadingMore ? "加载中…" : "加载更多"}
          </button>
        </div>
      )}
    </main>
  );
}

function HeroStory({
  item,
  onOpen,
}: {
  item: ViewNewsItem;
  onOpen(): void;
}) {
  return (
    <section
      aria-label={"阅读 " + item.title}
      className={`news-h5-hero${item.image ? "" : " is-text"}`}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen();
        }
      }}
      role="button"
      tabIndex={0}
    >
      {item.image ? (
        <img
          src={item.image}
          alt=""
          width={640}
          height={360}
          decoding="async"
          fetchPriority="high"
        />
      ) : (
        <span className="news-h5-hero__glyph" aria-hidden="true">
          {item.categoryId.slice(0, 1)}
        </span>
      )}
      <div className="news-h5-hero__content">
        <span className="news-h5-hero__kicker">
          <Flame size={12} />今日要闻
        </span>
        <h1>{item.title}</h1>
        <p>{item.summary}</p>
        <footer>
          <span>{item.source ?? "SDKWork 资讯"}</span>
          <span>{item.publishedLabel ?? formatPublishedAt(item.publishedAt)}</span>
        </footer>
      </div>
    </section>
  );
}

function ArticleCard({
  favorite,
  favoritePending,
  imageFirst,
  item,
  onOpen,
  onToggleFavorite,
}: {
  favorite: boolean;
  favoritePending: boolean;
  imageFirst: boolean;
  item: ViewNewsItem;
  onOpen(): void;
  onToggleFavorite(): void;
}) {
  return (
    <article
      aria-label={"阅读 " + item.title}
      className={`news-h5-card${imageFirst ? " has-large-image" : ""}`}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen();
        }
      }}
      role="button"
      tabIndex={0}
    >
      <div className="news-h5-card__content">
        <div className="news-h5-card__meta">
          <span>{item.categoryId}</span>
          {item.featured && <b><Flame size={11} />精选</b>}
        </div>
        <h3>{item.title}</h3>
        <p>{item.summary}</p>
        {item.reason && <blockquote>{item.reason}</blockquote>}
        <footer>
          <div>
            {item.source && <span>{item.source}</span>}
            <span>{item.publishedLabel ?? formatPublishedAt(item.publishedAt)}</span>
            {item.readMinutes && (
              <span><Clock3 size={11} />{item.readMinutes} 分钟</span>
            )}
          </div>
          <button
            aria-label={`${favorite ? "取消收藏" : "收藏"} ${item.title}`}
            aria-pressed={favorite}
            className={favorite ? "is-saved" : ""}
            disabled={favoritePending}
            onClick={(event) => {
              event.stopPropagation();
              onToggleFavorite();
            }}
            type="button"
          >
            {favoritePending
              ? <LoaderCircle className="is-spinning" size={16} />
              : <Bookmark fill={favorite ? "currentColor" : "none"} size={16} />}
          </button>
        </footer>
      </div>
      <NewsThumb item={item} />
    </article>
  );
}

function NewsThumb({ item }: { item: ViewNewsItem }) {
  if (item.image) {
    return (
      <img
        className="news-h5-card__image"
        src={item.image}
        alt=""
        width={104}
        height={78}
        loading="lazy"
        decoding="async"
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className={`news-h5-card__image news-h5-thumb-glyph is-${categoryTone(item.categoryId)}`}
    >
      {item.categoryId.slice(0, 1)}
    </div>
  );
}

function NewsRanking({ items }: { items: readonly ViewNewsItem[] }) {
  return (
    <section className="news-h5-ranking" aria-label="今日热榜">
      <header>
        <div>
          <h1>今日热榜</h1>
          <p>全网热度聚合 · 每 5 分钟更新</p>
        </div>
        <TrendingUp aria-hidden="true" size={19} />
      </header>
      <ol>
        {items.map((item, index) => (
          <li key={item.id}>
            <b className={index < 3 ? "is-hot" : ""}>{index + 1}</b>
            <div>
              <strong>{item.title}</strong>
              <span>{item.source ?? item.categoryId}</span>
            </div>
            <Flame aria-hidden="true" size={14} />
          </li>
        ))}
        {items.length === 0 && (
          <li className="is-empty">热榜正在聚合，请稍后刷新。</li>
        )}
      </ol>
    </section>
  );
}

function NewsH5Detail({
  commentsService,
  feedbackError,
  feedbackMessage,
  feedbackPending,
  item,
  onBack,
  onOpenRelated,
  onShare,
  onSubmitFeedback,
  relatedError,
  relatedItems,
}: {
  commentsService?: NewsCommentsService;
  feedbackError?: string;
  feedbackMessage?: string;
  feedbackPending?: boolean;
  item: ViewNewsItem;
  onBack(): void;
  onOpenRelated?(itemId: string): void;
  onShare?(): Promise<void>;
  onSubmitFeedback?(type: "less_like_this" | "more_like_this"): Promise<void>;
  relatedError?: string;
  relatedItems?: readonly ViewNewsItem[];
}) {
  const engagement = useNewsEngagement(commentsService, {
    id: item.id,
    kind: "news-item",
  });
  const [shareError, setShareError] = useState<string>();
  const [sharePending, setSharePending] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const keyPoints = buildKeyPoints(item);

  const submitShare = async () => {
    if (!onShare || sharePending) {
      return;
    }
    setSharePending(true);
    setShareError(undefined);
    try {
      await onShare();
    } catch {
      setShareError("分享失败，请重试");
    } finally {
      setSharePending(false);
    }
  };

  return (
    <div className={`news-h5-detail${largeText ? " is-large-text" : ""}`}>
      <header className="news-h5-detail__header">
        <button aria-label="返回新闻列表" onClick={onBack} type="button">
          <ArrowLeft size={20} />
        </button>
        <strong>资讯详情</strong>
        <div>
          {onShare && (
            <button
              aria-label="分享新闻"
              disabled={sharePending}
              onClick={() => void submitShare()}
              type="button"
            >
              {sharePending
                ? <LoaderCircle className="is-spinning" size={18} />
                : <Share2 size={18} />}
            </button>
          )}
          <button
            aria-label={engagement.liked ? "取消点赞" : "点赞新闻"}
            aria-pressed={engagement.liked}
            className={engagement.liked ? "is-liked" : ""}
            disabled={engagement.liking}
            onClick={() => void engagement.toggleLike()}
            type="button"
          >
            <Heart
              fill={engagement.liked ? "currentColor" : "none"}
              size={18}
            />
            <span className="news-h5-detail__count">
              {engagement.summary.likeCount}
            </span>
          </button>
          <button
            aria-label={engagement.favorited ? "取消收藏" : "收藏新闻"}
            aria-pressed={engagement.favorited}
            className={engagement.favorited ? "is-saved" : ""}
            disabled={engagement.pending}
            onClick={() => void engagement.toggleFavorite()}
            type="button"
          >
            {engagement.pending
              ? <LoaderCircle className="is-spinning" size={18} />
              : <Bookmark
                  fill={engagement.favorited ? "currentColor" : "none"}
                  size={18}
                />}
          </button>
        </div>
      </header>

      <main>
        {item.image && (
          <img
            className="news-h5-detail__cover"
            src={item.image}
            alt=""
            width={640}
            height={360}
            decoding="async"
            fetchPriority="high"
          />
        )}
        <div className="news-h5-detail__kicker">
          <span>{item.categoryId}</span>
          <span>{item.publishedLabel ?? formatPublishedAt(item.publishedAt)}</span>
        </div>
        <h1>{item.title}</h1>
        <div className="news-h5-detail__byline">
          <span className="news-h5-detail__avatar">
            {(item.source ?? item.authorName ?? "资").slice(0, 1)}
          </span>
          <div>
            <strong>{item.source ?? item.authorName ?? "SDKWork 资讯"}</strong>
            <small>
              {item.readMinutes ? `约 ${item.readMinutes} 分钟读完` : "优质内容"}
            </small>
          </div>
          <button
            aria-label={largeText ? "恢复标准字号" : "放大字号"}
            onClick={() => setLargeText((current) => !current)}
            type="button"
          >
            A{largeText ? "-" : "+"}
          </button>
        </div>

        <section className="news-h5-ai-summary" aria-label="智能摘要">
          <header><Sparkles size={15} /><strong>智能摘要</strong><span>AI 生成</span></header>
          <p>{item.summary}</p>
          {keyPoints.length > 0 && (
            <ul>
              {keyPoints.map((point) => <li key={point}>{point}</li>)}
            </ul>
          )}
        </section>

        <article className="news-h5-detail__body">
          {item.body
            ? item.body
                .split(/\r?\n\s*\r?\n/u)
                .map((paragraph) => paragraph.trim())
                .filter(Boolean)
                .map((paragraph) => <p key={paragraph}>{paragraph}</p>)
            : (
              <p className="news-h5-detail__summary-only">
                当前来源只提供摘要，原文将在来源同步后继续呈现。
              </p>
            )}
        </article>

        {item.tags.length > 0 && (
          <div className="news-h5-detail__tags">
            {item.tags.map((tag) => <span key={tag}>#{tag}</span>)}
          </div>
        )}

        {onSubmitFeedback && (
          <section className="news-h5-detail__feedback">
            <h2>这篇内容对你有帮助吗？</h2>
            <p>你的反馈会帮助改进推荐质量。</p>
            <div>
              <button
                disabled={feedbackPending}
                onClick={() => void onSubmitFeedback("more_like_this")}
                type="button"
              >
                <ThumbsUp size={16} />更多此类
              </button>
              <button
                disabled={feedbackPending}
                onClick={() => void onSubmitFeedback("less_like_this")}
                type="button"
              >
                <ThumbsDown size={16} />减少此类
              </button>
            </div>
            {(feedbackMessage || feedbackError || shareError) && (
              <span role={feedbackError || shareError ? "alert" : "status"}>
                {feedbackError ?? shareError ?? feedbackMessage}
              </span>
            )}
          </section>
        )}

        <NewsH5Comments
          service={commentsService}
          targetId={item.id}
          targetTitle={item.title}
        />

        {(relatedItems?.length ?? 0) > 0 && (
          <section className="news-h5-detail__related">
            <h2>继续阅读</h2>
            {relatedItems?.map((related) => (
              <button
                key={related.id}
                onClick={() => onOpenRelated?.(related.id)}
                type="button"
              >
                <div>
                  <span>{related.categoryId}</span>
                  <strong>{related.title}</strong>
                  <small>{related.summary}</small>
                </div>
                {related.image && (
                  <img
                    src={related.image}
                    alt=""
                    width={82}
                    height={62}
                    loading="lazy"
                    decoding="async"
                  />
                )}
              </button>
            ))}
          </section>
        )}
        {relatedError && (
          <p className="news-h5-command-error" role="status">{relatedError}</p>
        )}
      </main>

      <div className="news-h5-detail__actionbar">
        <button
          aria-label={engagement.liked ? "取消点赞" : "点赞新闻"}
          aria-pressed={engagement.liked}
          className={engagement.liked ? "is-liked" : ""}
          onClick={() => void engagement.toggleLike()}
          type="button"
        >
          <Heart
            fill={engagement.liked ? "currentColor" : "none"}
            size={18}
          />
          <span>
            {engagement.summary.likeCount > 0
              ? engagement.summary.likeCount
              : "点赞"}
          </span>
        </button>
        <button
          className={engagement.favorited ? "is-liked" : ""}
          onClick={() => void engagement.toggleFavorite()}
          type="button"
        >
          <Bookmark
            fill={engagement.favorited ? "currentColor" : "none"}
            size={18}
          />
          <span>{engagement.favorited ? "已收藏" : "收藏"}</span>
        </button>
        {onShare && (
          <button onClick={() => void submitShare()} type="button">
            <Share2 size={18} /><span>分享</span>
          </button>
        )}
        <button aria-label="调整字号" onClick={() => setLargeText((current) => !current)} type="button">
          <span className="news-h5-aa">Aa</span><span>字号</span>
        </button>
      </div>
    </div>
  );
}

function NewsDetailState({
  onBack,
  onRetry,
  status,
}: {
  onBack(): void;
  onRetry(): void;
  status: ReturnType<typeof useNewsArticleController>["status"];
}) {
  return (
    <div className="news-h5-detail">
      <header className="news-h5-detail__header">
        <button aria-label="返回新闻列表" onClick={onBack} type="button">
          <ArrowLeft size={20} />
        </button>
        <strong>资讯详情</strong>
        <span />
      </header>
      <main>
        <section
          className="news-h5-state"
          role={status === "error" ? "alert" : "status"}
        >
          {status === "loading" && <LoaderCircle className="is-spinning" size={22} />}
          <h2>{status === "error" ? "新闻详情加载失败" : "正在加载新闻详情"}</h2>
          {status === "error" && (
            <button onClick={onRetry} type="button">
              <RefreshCw size={14} />重试
            </button>
          )}
        </section>
      </main>
    </div>
  );
}

function NewsFeedState({
  onRetry,
  status,
}: {
  onRetry(): void;
  status: NewsFeedStatus;
}) {
  if (status === "ready") {
    return null;
  }
  if (status === "loading") {
    return (
      <section aria-live="polite" className="news-h5-state">
        <LoaderCircle className="is-spinning" size={22} />
        <h2>正在加载今日资讯</h2>
        <p>正在加载最新资讯。</p>
      </section>
    );
  }
  if (status === "unavailable") {
    return (
      <section className="news-h5-state" role="status">
        <WifiOff size={23} />
        <h2>新闻服务未连接</h2>
        <p>新闻服务暂时无法连接，请稍后重试。</p>
      </section>
    );
  }
  if (status === "error") {
    return (
      <section className="news-h5-state" role="alert">
        <WifiOff size={23} />
        <h2>新闻流暂不可用</h2>
        <button onClick={onRetry} type="button">
          <RefreshCw size={14} />重试
        </button>
      </section>
    );
  }
  return (
    <section className="news-h5-state" role="status">
      <Search size={23} />
      <h2>暂无匹配新闻</h2>
      <p>可以切换分类或调整搜索关键词。</p>
    </section>
  );
}

function NewsSearchState({
  onRetry,
  query,
  status,
}: {
  onRetry(): void;
  query: string;
  status: NewsFeedStatus;
}) {
  if (status === "ready") {
    return null;
  }
  if (status === "loading") {
    return (
      <section aria-live="polite" className="news-h5-state">
        <LoaderCircle className="is-spinning" size={22} />
        <h2>正在搜索</h2>
        <p>正在检索与“{query}”相关的资讯。</p>
      </section>
    );
  }
  if (status === "unavailable") {
    return (
      <section className="news-h5-state" role="status">
        <WifiOff size={23} />
        <h2>新闻服务未连接</h2>
        <p>新闻服务暂时无法连接，请稍后重试。</p>
      </section>
    );
  }
  if (status === "error") {
    return (
      <section className="news-h5-state" role="alert">
        <WifiOff size={23} />
        <h2>搜索暂不可用</h2>
        <button onClick={onRetry} type="button">
          <RefreshCw size={14} />重试
        </button>
      </section>
    );
  }
  return (
    <section className="news-h5-state" role="status">
      <Search size={23} />
      <h2>暂无匹配新闻</h2>
      <p>可以调整搜索关键词后重试。</p>
    </section>
  );
}

function toViewItem(item: NewsFeedItem, index: number): ViewNewsItem {
  return {
    ...(item.authorName ? { authorName: item.authorName } : {}),
    categoryId: item.categoryId,
    featured: item.featured,
    id: item.id,
    ...(index % 4 === 1 ? { image: NEWS_IMAGE_POOL[index % NEWS_IMAGE_POOL.length] } : {}),
    ...(item.publishedAt ? { publishedAt: item.publishedAt } : {}),
    ...(item.publishedAt ? { publishedLabel: formatPublishedAt(item.publishedAt) } : {}),
    ...(item.estimatedReadMinutes ? { readMinutes: item.estimatedReadMinutes } : {}),
    ...(item.reason ? { reason: item.reason } : {}),
    source: item.authorName ?? "SDKWork 资讯",
    summary: item.summary,
    tags: item.tags,
    title: item.title,
  };
}

function toDetailView(item: NewsArticle): ViewNewsItem {
  return {
    ...toViewItem(item, 0),
    ...(item.body ? { body: item.body } : {}),
  };
}

function categoryTone(category: string): string {
  const tones: Record<string, string> = {
    商业: "amber",
    国际: "blue",
    政策: "violet",
    科技: "cyan",
    财经: "green",
  };
  return tones[category] ?? "red";
}

function buildKeyPoints(item: ViewNewsItem): readonly string[] {
  return item.summary
    .split(/(?<=[。！？!?])\s*/u)
    .map((point) => point.trim())
    .filter((point) => point.length >= 12 && point !== item.summary)
    .slice(0, 3);
}

function withSetValue(
  current: ReadonlySet<string>,
  value: string,
): ReadonlySet<string> {
  const next = new Set(current);
  if (next.has(value)) {
    next.delete(value);
  } else {
    next.add(value);
  }
  return next;
}

function formatToday(): string {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(new Date());
}

function formatPublishedAt(value?: string): string {
  if (!value) {
    return "刚刚";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

const NEWS_IMAGE_POOL = [
  aiChipsImage,
  marketsImage,
  workspaceImage,
  newsroomImage,
  logisticsImage,
] as const;

const DEMO_CHANNELS: readonly NewsFeedChannel[] = [
  { id: "headlines", title: "要闻" },
  { id: "technology", title: "科技" },
  { id: "finance", title: "财经" },
  { id: "business", title: "商业" },
  { id: "world", title: "国际" },
  { id: "policy", title: "政策" },
];

const DEMO_LEAD: ViewNewsItem = {
  body: "过去的新闻产品依赖推荐算法，把用户留在一条不断刷新的信息流里。AI 时代的阅读方式开始转向长期协作：用户定义目标，智能体持续追踪变化并解释它们为什么重要。\n\n这意味着新闻产品需要同时处理来源筛选、事实核验和上下文整理。高质量的阅读体验不再是更多内容，而是在合适的时间交付更少但更有用的判断依据。\n\n对读者而言，真正稀缺的不是信息，而是可信的判断。把重复扫描交给智能体，把注意力留给需要决策的部分，正在成为新一代资讯产品的核心价值。",
  categoryId: "要闻",
  featured: true,
  id: "lead",
  image: newsroomImage,
  publishedLabel: "12 分钟前",
  readMinutes: 6,
  source: "SDKWork 研究院",
  summary:
    "用户不再需要消费所有内容，而是让不同角色的智能体持续阅读、验证并呈现真正影响决策的变化。",
  tags: ["AI 阅读", "信息流", "智能体"],
  title: "从信息流到智能体：新闻阅读正在发生结构性变化",
};

const DEMO_ITEMS: readonly ViewNewsItem[] = [
  {
    body: "企业正在把智能体从单次问答工具放进销售、客服和研发流程。\n\n随着任务持续执行，可靠性、权限边界和可观察性成为采购决策的核心。\n\n采购方开始要求智能体提供完整的执行轨迹、失败回滚机制以及可审计的权限记录，这些能力正在取代单纯的模型参数，成为新一轮选型的硬指标。",
    categoryId: "科技",
    featured: true,
    id: "1",
    image: aiChipsImage,
    publishedLabel: "42 分钟前",
    readMinutes: 5,
    source: "MIT Technology Review",
    summary:
      "从单次回答走向长期执行后，可靠性、权限边界和可观察性成为采购决策的核心。",
    tags: ["AI Agent", "企业软件"],
    title: "AI Agent 开始进入企业核心工作流，评估标准正在改变",
  },
  {
    body: "公开市场操作规模连续上升，短端利率回落。\n\n机构仍在观察政策传导到实体经济的速度，趋势判断保持谨慎。\n\n多家机构在最新策略报告中提示，资金面的宽松并不等同于信用扩张，后续仍需观察企业中长期贷款和居民消费信心的修复情况。",
    categoryId: "财经",
    featured: false,
    id: "2",
    image: marketsImage,
    publishedLabel: "1 小时前",
    readMinutes: 4,
    source: "第一财经",
    summary:
      "公开市场操作规模连续上升，短端利率回落，但机构对趋势判断仍保持谨慎。",
    tags: ["流动性", "货币政策"],
    title: "资金面延续宽松，市场关注下一阶段政策信号",
  },
  {
    body: "越来越多 AI 产品尝试按任务、调用或业务结果计费。\n\n当价值从席位转向结果，传统 SaaS 的增长和留存指标也需要重新解释。\n\n投资人开始关注单位任务成本、结果达成率和客户扩展收入，而不是单一的年度经常性收入。",
    categoryId: "商业",
    featured: false,
    id: "3",
    image: workspaceImage,
    publishedLabel: "2 小时前",
    readMinutes: 7,
    source: "Bloomberg",
    summary:
      "越来越多 AI 产品尝试按任务、调用或业务结果计费，传统 SaaS 指标面临重估。",
    tags: ["SaaS", "商业模式"],
    title: "企业软件定价从席位转向结果，新的商业模型浮出水面",
  },
  {
    body: "效率与韧性的权衡正在改变，企业开始重新评估供应商集中度。\n\n关键零部件的多源策略增加，也让库存和物流协同成为新的管理重点。\n\n区域化生产并不意味全球化结束，而是供应链从单一成本最优转向成本、时效与风险的多目标平衡。",
    categoryId: "国际",
    featured: false,
    id: "4",
    image: logisticsImage,
    publishedLabel: "3 小时前",
    readMinutes: 6,
    source: "Reuters",
    summary:
      "效率与韧性的权衡正在改变，关键零部件的多源策略明显增加。",
    tags: ["供应链", "制造业"],
    title: "全球供应链继续区域化，制造企业重新校准库存策略",
  },
  {
    body: "政策文件首次把数据要素流通与产业数字化放在同一框架下。\n\n地方试点将围绕公共数据授权运营、跨境数据流动和企业数据资产入表展开。\n\n业内普遍认为，清晰的权属和定价机制是数据要素市场从试点走向规模化交易的前提。",
    categoryId: "政策",
    featured: false,
    id: "5",
    image: newsroomImage,
    publishedLabel: "4 小时前",
    readMinutes: 4,
    source: "经济日报",
    summary:
      "数据要素市场建设提速，公共数据授权运营与数据资产入表成为试点重点。",
    tags: ["数据要素", "政策"],
    title: "数据要素市场化配置改革提速，多地启动新一轮试点",
  },
  {
    body: "新一代储能电芯在循环寿命和安全性上同时提升。\n\n成本下降与电网调峰需求叠加，让储能从配套设备变成独立的收益资产。\n\n不过，商业模式仍依赖电力市场规则，峰谷价差和辅助服务补偿决定项目回报。",
    categoryId: "科技",
    featured: false,
    id: "6",
    image: workspaceImage,
    publishedLabel: "5 小时前",
    readMinutes: 5,
    source: "财新",
    summary:
      "储能电芯技术迭代叠加电力市场改革，储能资产开始获得独立收益模型。",
    tags: ["新能源", "储能"],
    title: "储能产业进入价值重估期，技术迭代与市场机制同步推进",
  },
];

const DEMO_TRENDING: readonly ViewNewsItem[] = [
  DEMO_ITEMS[0]!,
  DEMO_LEAD,
  DEMO_ITEMS[4]!,
  DEMO_ITEMS[1]!,
  DEMO_ITEMS[5]!,
  DEMO_ITEMS[2]!,
  DEMO_ITEMS[3]!,
];

export default NewsH5News;
