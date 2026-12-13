/**
 * Type declarations for `tools/dev-server-config.mjs`.
 *
 * The dev-server fan-out table is authored once and consumed by the PC and H5
 * Vite configs, so it needs the same declaration surface a TypeScript module
 * would have (`APP_ONLINE_DEV_SPEC.md` section 2).
 */

export declare const DEV_API_PROXY_PREFIXES: readonly string[];

export declare const DEV_SERVER_WATCH_IGNORED: readonly string[];

export interface DevApiProxyEntry {
  target: string;
  changeOrigin: boolean;
  secure: boolean;
}

export declare function resolveDevApiProxyTarget(
  env?: Readonly<Record<string, string | undefined>>,
): string;

export declare function createDevApiProxy(
  env?: Readonly<Record<string, string | undefined>>,
): Readonly<Record<string, DevApiProxyEntry>> | undefined;
