/**
 * Shared four-state vocabulary for mini-program lists (baseline §3.10).
 *
 * The vocabulary is identical across surfaces: loading, unavailable, error and
 * empty, with the H5 copy carried by each page's projection.
 */
export type NewsLoadStatus = "empty" | "error" | "loading" | "ready" | "unavailable";

/** Maps a rejected load onto the `unavailable` or `error` state. */
export function resolveNewsFailureStatus(error: unknown): "error" | "unavailable" {
  const code = (error as { code?: unknown } | undefined)?.code;
  return code === "unavailable" ? "unavailable" : "error";
}
