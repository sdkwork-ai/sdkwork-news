/**
 * Dev-server configuration shared by the PC and H5 Vite surfaces.
 *
 * Two concerns live here because both browser surfaces must stay identical:
 *
 * 1. **API fan-out.** `APP_ONLINE_DEV_SPEC.md` section 2 and
 *    `PNPM_SCRIPT_SPEC.md` section 3.1 keep a browser document same-origin and
 *    reach a deployed edge through the dev server (server-side fan-out) instead
 *    of a cross-origin browser base URL. The selected edge is carried by the
 *    online dev session (`pnpm prod`) as `SDKWORK_DEV_API_PROXY_TARGET`; the
 *    surfaces only translate it into their proxy table. Without the variable the
 *    previous behavior is kept exactly: no Vite-side proxy, because
 *    `pnpm dev` / `pnpm dev:cloud` are served through the `sdkwork-app`
 *    development ingress, which owns the fan-out for those lifecycles.
 *
 * 2. **Watch policy.** Editors and agents write atomically through rename
 *    siblings (`package.json~RF4e6e163.TMP`, `*.tmp`, `*.tmpdir/`). Watching a
 *    locked sibling makes the Windows file watcher throw `EBUSY` and kills the
 *    dev server, so the watcher only follows real sources.
 */

/**
 * Canonical SDKWork API path prefixes the news clients call on an edge.
 *
 * Kept in sync with the dev-ingress matcher (`matchCanonicalApiPath` in
 * `@sdkwork/app-topology`) so a fan-out session forwards every SDK surface the
 * deployed client uses, not only the app API.
 */
export const DEV_API_PROXY_PREFIXES = Object.freeze([
  "/api",
  "/app/v3/api",
  "/backend/v3/api",
  "/im/v3/api",
  "/open/v3/api",
  "/healthz",
  "/livez",
  "/metrics",
  "/openapi.json",
  "/readyz",
]);

/** Atomic-write and swap artifacts the file watcher must never follow. */
export const DEV_SERVER_WATCH_IGNORED = Object.freeze([
  "**/*.tmpdir/**",
  "**/*.tmp",
  "**/*.TMP",
  "**/*~RF*",
  "**/~$*",
  "**/.*.swp",
]);

/**
 * Resolve the dev-server fan-out target.
 *
 * The value must be an absolute credential-free HTTP(S) origin: a proxy target
 * is a server-side destination, never a path-bearing client base URL. An absent
 * value means "this surface does not fan out", so `pnpm dev` keeps working
 * without a Vite-side proxy.
 *
 * @param {Record<string, string | undefined>} [env] process environment.
 * @returns {string} normalized origin, or an empty string when unset.
 */
export function resolveDevApiProxyTarget(env = process.env) {
  const raw = String(env.SDKWORK_DEV_API_PROXY_TARGET ?? "").trim();
  if (!raw) {
    return "";
  }
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error("SDKWORK_DEV_API_PROXY_TARGET must be an absolute HTTP(S) origin.");
  }
  if (
    (parsed.protocol !== "http:" && parsed.protocol !== "https:")
    || parsed.username !== ""
    || parsed.password !== ""
    || parsed.pathname !== "/"
    || parsed.search !== ""
    || parsed.hash !== ""
  ) {
    throw new Error(
      "SDKWORK_DEV_API_PROXY_TARGET must be an absolute HTTP(S) origin without credentials, path, query, or fragment.",
    );
  }
  return parsed.origin;
}

/**
 * Build a Vite `server.proxy` table that fans every API prefix out to the
 * selected edge.
 *
 * @param {Record<string, string | undefined>} [env] process environment.
 * @returns {Record<string, { target: string, changeOrigin: boolean, secure: boolean }> | undefined}
 *   proxy table, or `undefined` when the surface runs without a Vite-side fan-out.
 */
export function createDevApiProxy(env = process.env) {
  const target = resolveDevApiProxyTarget(env);
  if (!target) {
    return undefined;
  }
  const secure = target.startsWith("https:");
  return Object.fromEntries(
    DEV_API_PROXY_PREFIXES.map((prefix) => [
      prefix,
      { target, changeOrigin: true, secure },
    ]),
  );
}
