/**
 * `pnpm prod -- --oem-domain <domain>` surface overlay for one Vite renderer.
 *
 * The launcher verifies the domain-named OEM carrier before it starts either
 * renderer. The shared parent environment can carry only one surface's public
 * token, so PC and H5 each read their own carrier through these markers. The
 * committed default-brand `.env.<profile>` files are never rewritten.
 */

import fs from 'node:fs';
import path from 'node:path';

export const NEWS_OEM_DEV_SURFACE_CONFIG_DIR_ENV = 'SDKWORK_NEWS_OEM_DEV_SURFACE_CONFIG_DIR';
export const NEWS_OEM_DEV_PROFILE_ID_ENV = 'SDKWORK_NEWS_OEM_DEV_PROFILE_ID';
export const OEM_DOMAIN_ENV = 'SDKWORK_OEM_DOMAIN';

function trimmed(value) {
  return String(value ?? '').trim();
}

function parseEnvFile(content) {
  const values = {};
  for (const [lineIndex, rawLine] of String(content ?? '').split(/\r?\n/u).entries()) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const normalized = line.startsWith('export ') ? line.slice('export '.length).trim() : line;
    const separator = normalized.indexOf('=');
    if (separator <= 0) {
      if (!normalized.includes('=')) continue;
      throw new Error(`Invalid OEM surface env line ${lineIndex + 1}: ${rawLine}`);
    }
    const key = normalized.slice(0, separator).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/u.test(key)) {
      throw new Error(`Invalid OEM surface env key on line ${lineIndex + 1}: ${key}`);
    }
    let value = normalized.slice(separator + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"'))
      || (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

/** Resolve the verified OEM surface carrier for this renderer, or null outside OEM mode. */
export function resolveNewsOemDevSurfaceEnvFile({ configDir, env = process.env } = {}) {
  const directory = trimmed(env?.[NEWS_OEM_DEV_SURFACE_CONFIG_DIR_ENV]);
  if (!directory) return null;
  const domain = trimmed(env?.[OEM_DOMAIN_ENV]);
  const profileId = trimmed(env?.[NEWS_OEM_DEV_PROFILE_ID_ENV]);
  if (!domain || !profileId) {
    throw new Error(
      `${NEWS_OEM_DEV_SURFACE_CONFIG_DIR_ENV} requires ${OEM_DOMAIN_ENV} and `
      + `${NEWS_OEM_DEV_PROFILE_ID_ENV}.`,
    );
  }
  const surfaceId = path.basename(path.resolve(configDir ?? process.cwd()));
  const filePath = path.join(
    path.resolve(directory),
    `${domain}.${surfaceId}.${profileId}.env`,
  );
  if (!fs.existsSync(filePath)) {
    throw new Error(
      `OEM online-dev surface config is missing: ${filePath}. `
      + `Run node ../sdkwork-specs/tools/oem-build-context.mjs --root . --oem-domain ${domain}.`,
    );
  }
  return filePath;
}

/** Read this renderer's domain-named environment carrier. */
export function readNewsOemDevSurfaceEnv({ configDir, env = process.env } = {}) {
  const filePath = resolveNewsOemDevSurfaceEnvFile({ configDir, env });
  return filePath ? parseEnvFile(fs.readFileSync(filePath, 'utf8')) : {};
}

/** Apply the carrier to this renderer process before Vite loads its client env. */
export function applyNewsOemDevSurfaceEnv({ configDir, env = process.env } = {}) {
  const values = readNewsOemDevSurfaceEnv({ configDir, env });
  for (const [key, value] of Object.entries(values)) env[key] = value;
  return values;
}
