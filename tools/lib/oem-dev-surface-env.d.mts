export const NEWS_OEM_DEV_SURFACE_CONFIG_DIR_ENV: string;
export const NEWS_OEM_DEV_PROFILE_ID_ENV: string;
export const OEM_DOMAIN_ENV: string;

export interface NewsOemDevSurfaceEnvironmentOptions {
  configDir?: string;
  env?: Record<string, string | undefined>;
}

export function resolveNewsOemDevSurfaceEnvFile(
  options?: NewsOemDevSurfaceEnvironmentOptions,
): string | null;

export function readNewsOemDevSurfaceEnv(
  options?: NewsOemDevSurfaceEnvironmentOptions,
): Record<string, string>;

export function applyNewsOemDevSurfaceEnv(
  options?: NewsOemDevSurfaceEnvironmentOptions,
): Record<string, string>;
