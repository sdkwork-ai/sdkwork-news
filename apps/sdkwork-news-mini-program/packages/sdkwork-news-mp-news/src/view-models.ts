import type { NewsArticle, NewsItem } from "@sdkwork/news-mp-core";

export interface NewsFeedCardView {
  readonly categoryLabel: string;
  readonly featured: boolean;
  readonly id: string;
  readonly image?: string;
  readonly publishedLabel: string;
  readonly readLabel: string;
  readonly reason?: string;
  readonly readMinutes?: number;
  readonly source: string;
  readonly summary: string;
  readonly title: string;
}

export interface NewsArticleView extends NewsFeedCardView {
  readonly body: readonly string[];
  readonly keyPoints: readonly string[];
  readonly tags: readonly string[];
}

/** Card projection with the presentation flags the list renderer toggles. */
export interface NewsFeedCardData extends NewsFeedCardView {
  readonly favorite: boolean;
  readonly favoritePending: boolean;
  readonly largeImage: boolean;
  readonly thumbGlyph: string;
  readonly thumbTone: "accent" | "amber";
}

/** One row of the inline "今日热榜" view (baseline §3.9). */
export interface NewsRankingRow {
  readonly id: string;
  readonly isHot: boolean;
  readonly rank: number;
  readonly source: string;
  readonly title: string;
}

export interface NewsFeedCardOptions {
  readonly favorite?: boolean;
  readonly favoritePending?: boolean;
  readonly largeImage?: boolean;
}

const CATEGORY_LABELS: Readonly<Record<string, string>> = {
  business: "商业",
  finance: "财经",
  headlines: "要闻",
  policy: "政策",
  technology: "科技",
  world: "国际",
};

export function resolveCategoryLabel(categoryId: string): string {
  return CATEGORY_LABELS[categoryId] ?? categoryId;
}

export function toFeedCardView(item: NewsItem): NewsFeedCardView {
  return {
    categoryLabel: resolveCategoryLabel(item.categoryId),
    featured: item.featured,
    id: item.id,
    ...(item.image ? { image: item.image } : {}),
    publishedLabel: item.publishedLabel,
    readLabel: item.readMinutes ? `${item.readMinutes} 分钟` : "",
    ...(item.readMinutes ? { readMinutes: item.readMinutes } : {}),
    ...(item.reason ? { reason: item.reason } : {}),
    source: item.source,
    summary: item.summary,
    title: item.title,
  };
}

export function toArticleView(article: NewsArticle): NewsArticleView {
  return {
    ...toFeedCardView(article),
    body: article.body,
    keyPoints: buildKeyPoints(article),
    tags: article.tags,
  };
}

/**
 * Adds the per-render flags used by the mini-program card markup: the saved
 * state of the independent favourite button, the first-card large image
 * variant and the glyph shown when a card has no image.
 */
export function toFeedCardData(
  view: NewsFeedCardView,
  options: NewsFeedCardOptions = {},
): NewsFeedCardData {
  return {
    ...view,
    favorite: options.favorite ?? false,
    favoritePending: options.favoritePending ?? false,
    largeImage: options.largeImage ?? false,
    thumbGlyph: view.categoryLabel.slice(0, 1),
    thumbTone: view.categoryLabel === "商业" ? "amber" : "accent",
  };
}

/** Projects trending items into ranked rows; the first three are "hot". */
export function toRankingRows(
  items: readonly NewsFeedCardView[],
): readonly NewsRankingRow[] {
  return items.map((item, index) => ({
    id: item.id,
    isHot: index < 3,
    rank: index + 1,
    source: item.source,
    title: item.title,
  }));
}

function buildKeyPoints(article: NewsArticle): readonly string[] {
  const points = article.body
    .flatMap((paragraph) => paragraph.split(/(?<=[。！？!?])\s*/u))
    .map((point) => point.trim())
    .filter((point) => point.length >= 18 && point !== article.summary);
  return points.slice(0, 3);
}
