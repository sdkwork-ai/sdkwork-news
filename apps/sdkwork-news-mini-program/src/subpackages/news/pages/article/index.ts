import type { NewsComment } from "@sdkwork/news-comments-service";
import { formatReadingTime, resolveNewsFailureStatus } from "@sdkwork/news-mp-commons";
import {
  readNewsFavoriteIds,
  setNewsFavorite,
  toArticleView,
  toFeedCardView,
  type NewsArticleView,
} from "@sdkwork/news-mp-news";

import {
  applyNewsMiniProgramTheme,
  readCapsuleRightInset,
  releaseNewsMiniProgramTheme,
} from "../../../../bootstrap/chrome.js";
import { getNewsMiniProgramRuntime } from "../../../../bootstrap/runtime.js";

const COMMENT_PAGE_SIZE = 8;

type CommentsStatus = "error" | "loading" | "ready" | "unavailable";

interface ArticleView extends NewsArticleView {
  readonly avatarText: string;
  readonly bylineMeta: string;
  readonly showSummaryOnly: boolean;
}

interface CommentView {
  readonly authorName: string;
  readonly avatarText: string;
  readonly body: string;
  readonly canDelete: boolean;
  readonly id: string;
  readonly likeCount: number;
  readonly quoteAuthorName?: string;
  readonly timeLabel: string;
  readonly viewerLiked: boolean;
}

interface RelatedView {
  readonly categoryLabel: string;
  readonly id: string;
  readonly image?: string;
  readonly summary: string;
  readonly title: string;
}

interface ArticlePageData {
  accentClass: string;
  actionError: string;
  articleId: string;
  appbarRight: number;
  article?: ArticleView;
  commentHasMore: boolean;
  commentInput: string;
  commentLoadingMore: boolean;
  commentPage: number;
  commentReplyTo?: { id: string; name: string };
  commentSubmitting: boolean;
  comments: CommentView[];
  commentsCount: number;
  commentsError: string;
  commentsStatus: CommentsStatus;
  commentsThreadId: string;
  errorMessage: string;
  favoritePending: boolean;
  feedbackMessage: string;
  feedbackPending: boolean;
  feedbackTone: "error" | "info";
  isLargeText: boolean;
  likeCount: number;
  likePending: boolean;
  liked: boolean;
  related: readonly RelatedView[];
  relatedError: string;
  saved: boolean;
  sharePending: boolean;
  status: "error" | "loading" | "ready";
  statusBarHeight: number;
  themeClass: string;
}

interface ArticlePageContext {
  data: ArticlePageData;
  setData(data: Partial<ArticlePageData>): void;
}

interface WeixinEvent {
  currentTarget: { dataset: Record<string, string | undefined> };
}

interface WeixinInputEvent {
  detail: { value: string };
}

interface ArticlePageConfig {
  data: ArticlePageData;
  onLoad(this: ArticlePageContext, options: Record<string, string | undefined>): void;
  onShow(this: ArticlePageContext): void;
  onUnload(this: ArticlePageContext): void;
  onShareAppMessage(this: ArticlePageContext): { path: string; title: string };
  cancelCommentReply(this: ArticlePageContext): void;
  deleteComment(this: ArticlePageContext, event: WeixinEvent): void;
  feedback(this: ArticlePageContext, event: WeixinEvent): void;
  goBack(this: ArticlePageContext): void;
  loadMoreComments(this: ArticlePageContext): void;
  onCommentInput(this: ArticlePageContext, event: WeixinInputEvent): void;
  openRelated(this: ArticlePageContext, event: WeixinEvent): void;
  replyToComment(this: ArticlePageContext, event: WeixinEvent): void;
  retry(this: ArticlePageContext): void;
  share(this: ArticlePageContext): void;
  submitComment(this: ArticlePageContext): void;
  toggleArticleLike(this: ArticlePageContext): void;
  toggleCommentLike(this: ArticlePageContext, event: WeixinEvent): void;
  toggleFont(this: ArticlePageContext): void;
  toggleSave(this: ArticlePageContext): void;
}

Page<ArticlePageConfig>({
  data: {
    accentClass: "nw-accent-blue",
    actionError: "",
    articleId: "",
    appbarRight: 14,
    commentHasMore: false,
    commentInput: "",
    commentLoadingMore: false,
    commentPage: 1,
    commentSubmitting: false,
    comments: [],
    commentsCount: 0,
    commentsError: "",
    commentsStatus: "loading",
    commentsThreadId: "",
    errorMessage: "",
    favoritePending: false,
    feedbackMessage: "",
    feedbackPending: false,
    feedbackTone: "info",
    isLargeText: false,
    likeCount: 0,
    likePending: false,
    liked: false,
    related: [],
    relatedError: "",
    saved: false,
    sharePending: false,
    status: "loading",
    statusBarHeight: 24,
    themeClass: "nw-theme-light",
  },

  onLoad(options) {
    const runtime = getNewsMiniProgramRuntime();
    this.setData({
      appbarRight: Math.max(14, readCapsuleRightInset()),
      statusBarHeight: runtime.host.statusBarHeight(),
    });
    const id = options.id;
    if (!id) {
      this.setData({ errorMessage: "缺少资讯编号", status: "error" });
      return;
    }
    this.setData({ articleId: id });
    void loadArticle(this, id);
  },

  onShow() {
    applyNewsMiniProgramTheme(this);
  },

  onUnload() {
    releaseNewsMiniProgramTheme(this);
  },

  onShareAppMessage() {
    const article = this.data.article;
    return {
      path: article
        ? `/subpackages/news/pages/article/index?id=${encodeURIComponent(article.id)}`
        : "/pages/feed/index",
      title: article?.title ?? "SDKWork 头条",
    };
  },

  cancelCommentReply() {
    this.setData({ commentReplyTo: undefined });
  },

  deleteComment(event) {
    const id = event.currentTarget.dataset.id;
    if (!id) {
      return;
    }
    void deleteComment(this, id);
  },

  feedback(event) {
    const article = this.data.article;
    if (!article || this.data.feedbackPending) {
      return;
    }
    const type = event.currentTarget.dataset.type === "less_like_this"
      ? "less_like_this"
      : "more_like_this";
    void submitFeedback(this, article.id, type);
  },

  goBack() {
    void getNewsMiniProgramRuntime().host.navigateBack();
  },

  loadMoreComments() {
    if (
      !this.data.commentsThreadId
      || !this.data.commentHasMore
      || this.data.commentLoadingMore
    ) {
      return;
    }
    void loadMoreComments(this, this.data.commentsThreadId);
  },

  onCommentInput(event) {
    this.setData({ commentInput: event.detail.value.slice(0, 300) });
  },

  openRelated(event) {
    const id = event.currentTarget.dataset.id;
    if (!id || id === this.data.articleId) {
      return;
    }
    this.setData({
      actionError: "",
      article: undefined,
      articleId: id,
      commentHasMore: false,
      commentInput: "",
      commentLoadingMore: false,
      commentPage: 1,
      commentReplyTo: undefined,
      comments: [],
      commentsCount: 0,
      commentsStatus: "loading",
      commentsThreadId: "",
      errorMessage: "",
      favoritePending: false,
      feedbackMessage: "",
      feedbackPending: false,
      feedbackTone: "info",
      isLargeText: false,
      likeCount: 0,
      likePending: false,
      liked: false,
      related: [],
      relatedError: "",
      saved: false,
      sharePending: false,
      status: "loading",
    });
    void loadArticle(this, id);
  },

  replyToComment(event) {
    const id = event.currentTarget.dataset.id;
    const name = event.currentTarget.dataset.name;
    if (!id || !name) {
      return;
    }
    this.setData({ commentReplyTo: { id, name } });
  },

  retry() {
    const id = this.data.articleId;
    if (id) {
      void loadArticle(this, id);
    }
  },

  share() {
    const article = this.data.article;
    if (!article || this.data.sharePending) {
      return;
    }
    void shareArticle(this, article);
  },

  submitComment() {
    const body = this.data.commentInput.trim();
    if (!this.data.commentsThreadId || !body || this.data.commentSubmitting) {
      return;
    }
    void submitComment(this, this.data.commentsThreadId, body);
  },

  toggleArticleLike() {
    if (!this.data.article || this.data.likePending) {
      return;
    }
    void toggleArticleLike(this, this.data.article.id);
  },

  toggleCommentLike(event) {
    const id = event.currentTarget.dataset.id;
    if (!id) {
      return;
    }
    void toggleCommentLike(this, id);
  },

  toggleFont() {
    this.setData({ isLargeText: !this.data.isLargeText });
  },

  toggleSave() {
    if (!this.data.article || this.data.favoritePending) {
      return;
    }
    void toggleSaved(this, this.data.article.id);
  },
});

async function loadArticle(page: ArticlePageContext, id: string): Promise<void> {
  page.setData({ errorMessage: "", status: "loading" });
  const runtime = getNewsMiniProgramRuntime();
  try {
    const [article, savedIds] = await Promise.all([
      runtime.service.getArticle(id),
      readNewsFavoriteIds(runtime.host),
    ]);
    const view = toArticleView(article);
    page.setData({
      article: {
        ...view,
        avatarText: (view.source || "资").slice(0, 1),
        bylineMeta: formatReadingTime(view.readMinutes),
        showSummaryOnly: view.body.length === 0,
      },
      saved: savedIds.includes(id),
      status: "ready",
    });
    void loadComments(page, id, view.title);
    void loadEngagement(page, id);
    void loadRelated(page, id);
  } catch (error) {
    page.setData({
      errorMessage: error instanceof Error ? error.message : "资讯加载失败",
      status: "error",
    });
  }
}

async function loadEngagement(
  page: ArticlePageContext,
  articleId: string,
): Promise<void> {
  const runtime = getNewsMiniProgramRuntime();
  try {
    await runtime.comments.recordVisit({ id: articleId });
    const state = await runtime.comments.getEngagement({ id: articleId });
    page.setData({
      likeCount: state.summary.likeCount,
      liked: state.liked,
      saved: state.favorited || page.data.saved,
    });
  } catch {
    // Engagement is optional: keep the locally cached save/like state.
  }
}

async function loadRelated(
  page: ArticlePageContext,
  articleId: string,
): Promise<void> {
  page.setData({ relatedError: "" });
  try {
    const result = await getNewsMiniProgramRuntime().service.listFeed({ pageSize: 6 });
    const related = result.items
      .map(toFeedCardView)
      .filter((item) => item.id !== articleId)
      .slice(0, 3)
      .map((item) => ({
        categoryLabel: item.categoryLabel,
        id: item.id,
        ...(item.image ? { image: item.image } : {}),
        summary: item.summary,
        title: item.title,
      }));
    page.setData({ related });
  } catch {
    page.setData({ relatedError: "相关新闻暂不可用" });
  }
}

async function shareArticle(
  page: ArticlePageContext,
  article: ArticleView,
): Promise<void> {
  const runtime = getNewsMiniProgramRuntime();
  page.setData({ sharePending: true });
  try {
    await runtime.host.copyText(
      `${article.title}\n${article.summary}\n—— SDKWork 头条`,
    );
    page.setData({ sharePending: false });
    await runtime.host.showToast("分享文案已复制");
  } catch {
    page.setData({
      feedbackMessage: "分享失败，请重试",
      feedbackPending: false,
      feedbackTone: "error",
      sharePending: false,
    });
  }
}

async function submitFeedback(
  page: ArticlePageContext,
  articleId: string,
  type: "less_like_this" | "more_like_this",
): Promise<void> {
  const runtime = getNewsMiniProgramRuntime();
  page.setData({ feedbackMessage: "", feedbackPending: true, feedbackTone: "info" });
  try {
    await runtime.service.submitFeedback?.({ id: articleId, type });
    page.setData({
      feedbackMessage: "反馈已提交，将用于优化后续推荐",
      feedbackPending: false,
    });
  } catch {
    page.setData({
      feedbackMessage: "反馈提交失败，请重试",
      feedbackPending: false,
      feedbackTone: "error",
    });
  }
}

async function toggleSaved(
  page: ArticlePageContext,
  articleId: string,
): Promise<void> {
  const runtime = getNewsMiniProgramRuntime();
  const current = page.data.saved;
  const next = !current;
  page.setData({ favoritePending: true, saved: next });
  try {
    await setNewsFavorite(
      { host: runtime.host, remote: runtime.comments },
      articleId,
      next,
    );
    page.setData({ favoritePending: false });
    await runtime.host.showToast(next ? "已收藏" : "已取消收藏");
  } catch {
    page.setData({ favoritePending: false, saved: current });
    await runtime.host.showToast(
      next ? "收藏失败，请重试" : "取消收藏失败，请重试",
    );
  }
}

async function toggleArticleLike(
  page: ArticlePageContext,
  articleId: string,
): Promise<void> {
  const runtime = getNewsMiniProgramRuntime();
  const current = page.data.liked;
  const next = !current;
  const count = page.data.likeCount;
  page.setData({
    likeCount: Math.max(0, count + (next ? 1 : -1)),
    liked: next,
    likePending: true,
  });
  try {
    await runtime.comments.setTargetLike({ id: articleId }, next);
    page.setData({ likePending: false });
  } catch {
    page.setData({ likeCount: count, liked: current, likePending: false });
    await runtime.host.showToast("点赞失败，请重试");
  }
}

async function loadComments(
  page: ArticlePageContext,
  articleId: string,
  title: string,
): Promise<void> {
  page.setData({ commentsError: "", commentsStatus: "loading" });
  const runtime = getNewsMiniProgramRuntime();
  try {
    const thread = await runtime.comments.ensureThread({
      id: articleId,
      ...(title ? { title } : {}),
    });
    const [commentPage, summary] = await Promise.all([
      runtime.comments.listComments(thread.id, { page: 1, pageSize: COMMENT_PAGE_SIZE }),
      runtime.comments.getSummary(thread.id),
    ]);
    page.setData({
      commentHasMore: commentPage.hasMore,
      commentPage: 1,
      comments: commentPage.items.map(toCommentView),
      commentsCount: summary.publishedCount,
      commentsStatus: "ready",
      commentsThreadId: thread.id,
    });
  } catch (error) {
    page.setData(commentFailure(error));
  }
}

async function loadMoreComments(
  page: ArticlePageContext,
  threadId: string,
): Promise<void> {
  page.setData({ commentLoadingMore: true });
  try {
    const nextPage = page.data.commentPage + 1;
    const result = await getNewsMiniProgramRuntime().comments.listComments(threadId, {
      page: nextPage,
      pageSize: COMMENT_PAGE_SIZE,
    });
    page.setData({
      commentHasMore: result.hasMore,
      commentLoadingMore: false,
      commentPage: nextPage,
      comments: [...page.data.comments, ...result.items.map(toCommentView)],
    });
  } catch {
    page.setData({
      actionError: "评论加载失败，请重试",
      commentLoadingMore: false,
    });
  }
}

async function submitComment(
  page: ArticlePageContext,
  threadId: string,
  body: string,
): Promise<void> {
  page.setData({ commentSubmitting: true });
  const runtime = getNewsMiniProgramRuntime();
  try {
    const comment = await runtime.comments.createComment(threadId, {
      body,
      ...(page.data.commentReplyTo ? { parentId: page.data.commentReplyTo.id } : {}),
    });
    const summary = await runtime.comments.getSummary(threadId);
    page.setData({
      actionError: "",
      commentInput: "",
      commentReplyTo: undefined,
      commentSubmitting: false,
      comments: [toCommentView(comment), ...page.data.comments],
      commentsCount: summary.publishedCount,
    });
  } catch {
    page.setData({
      actionError: "评论发布失败，请重试",
      commentSubmitting: false,
    });
  }
}

async function deleteComment(
  page: ArticlePageContext,
  commentId: string,
): Promise<void> {
  const runtime = getNewsMiniProgramRuntime();
  try {
    await runtime.comments.deleteComment(commentId);
    page.setData({
      actionError: "",
      comments: page.data.comments.filter((comment) => comment.id !== commentId),
      commentsCount: Math.max(0, page.data.commentsCount - 1),
    });
  } catch {
    page.setData({ actionError: "删除失败，请重试" });
  }
}

async function toggleCommentLike(
  page: ArticlePageContext,
  commentId: string,
): Promise<void> {
  const current = page.data.comments.find((comment) => comment.id === commentId);
  if (!current) {
    return;
  }
  const nextLiked = !current.viewerLiked;
  const nextComments = withCommentLike(page.data.comments, commentId, nextLiked);
  page.setData({ actionError: "", comments: nextComments });
  try {
    await getNewsMiniProgramRuntime().comments.setCommentLike(commentId, nextLiked);
  } catch {
    page.setData({
      actionError: "点赞失败，请重试",
      comments: page.data.comments.map((comment) =>
        comment.id === commentId ? current : comment
      ),
    });
  }
}

function withCommentLike(
  comments: readonly CommentView[],
  commentId: string,
  liked: boolean,
): CommentView[] {
  return comments.map((comment) =>
    comment.id === commentId
      ? {
          ...comment,
          likeCount: Math.max(0, comment.likeCount + (liked ? 1 : -1)),
          viewerLiked: liked,
        }
      : comment
  );
}

function commentFailure(error: unknown): Partial<ArticlePageData> {
  const status = resolveNewsFailureStatus(error);
  return {
    commentsError: error instanceof Error ? error.message : "评论加载失败",
    commentsStatus: status === "unavailable" ? "unavailable" : "error",
  };
}

function toCommentView(comment: NewsComment): CommentView {
  return {
    authorName: comment.authorName,
    avatarText: comment.authorName.slice(0, 1),
    body: comment.body,
    canDelete: comment.authorId === "viewer",
    id: comment.id,
    likeCount: comment.likeCount,
    ...(comment.quoteAuthorName ? { quoteAuthorName: comment.quoteAuthorName } : {}),
    timeLabel: formatCommentTime(comment.createdAt),
    viewerLiked: comment.viewerLiked,
  };
}

function formatCommentTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  const minutes = Math.round((date.getTime() - Date.now()) / 60_000);
  if (Math.abs(minutes) < 60) {
    return minutes === 0 ? "刚刚" : `${Math.abs(minutes)} 分钟前`;
  }
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) {
    return `${Math.abs(hours)} 小时前`;
  }
  return `${Math.abs(Math.round(hours / 24))} 天前`;
}
