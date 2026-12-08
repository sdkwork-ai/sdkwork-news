import type { NewsMiniProgramHost } from "@sdkwork/news-mp-core";

/**
 * Local favourites projection.
 *
 * The mini-program keeps the saved-article ids in platform storage (the same
 * key the previous implementation used) and mirrors the toggle to the comments
 * engagement service when one is available. Both collaborators arrive as ports,
 * so this package never touches platform APIs and the pages stay thin.
 */

export const NEWS_SAVED_STORAGE_KEY = "sdkwork.news.saved.v1";

/** Structural subset of `NewsCommentsService` used for favourites. */
export interface NewsFavoriteRemote {
  setFavorite(target: { id: string }, favorite: boolean): Promise<void>;
}

export interface NewsFavoriteDeps {
  readonly host: NewsMiniProgramHost;
  readonly remote?: NewsFavoriteRemote;
}

export async function readNewsFavoriteIds(
  host: NewsMiniProgramHost,
): Promise<readonly string[]> {
  try {
    const stored = await host.getStorage<string[]>(NEWS_SAVED_STORAGE_KEY);
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

export function withNewsFavorite(
  ids: readonly string[],
  articleId: string,
  saved: boolean,
): readonly string[] {
  return saved
    ? [...new Set([...ids, articleId])]
    : ids.filter((id) => id !== articleId);
}

/**
 * Persists a favourite toggle. The remote call runs first so a failed sync
 * never leaves storage claiming a saved article the service rejected.
 */
export async function setNewsFavorite(
  deps: NewsFavoriteDeps,
  articleId: string,
  saved: boolean,
): Promise<readonly string[]> {
  if (deps.remote) {
    await deps.remote.setFavorite({ id: articleId }, saved);
  }
  const current = await readNewsFavoriteIds(deps.host);
  const next = withNewsFavorite(current, articleId, saved);
  await deps.host.setStorage(NEWS_SAVED_STORAGE_KEY, [...next]);
  return next;
}
