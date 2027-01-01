import path from "node:path";

import { applyNewsOemDevSurfaceEnv } from '../../tools/lib/oem-dev-surface-env.mjs';
import { resolveViteEnvironment } from '../../../sdkwork-specs/tools/vite-runtime-profile.mjs';
import { resolveBrowserDistOutDir } from '../../../sdkwork-specs/tools/browser-dist-layout.mjs';
import { DEV_SERVER_WATCH_IGNORED, createDevApiProxy } from '../../tools/dev-server-config.mjs';
import {
  createNewsPerformanceHtmlPlugin,
  createNewsPrecompressPlugin,
  createNewsStaticChunkCycleGuardPlugin,
} from '../../tools/news-browser-performance.mjs';
import {
  createSdkworkCredentialEntryBootstrapVitePlugin,
  createSdkworkPublicApplicationAccessTokenVitePlugin,
} from '@sdkwork/iam-credential-entry/vite';

import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

const PROFILE_MODE_PATTERN = /^(standalone|cloud)\.(development|test|staging|demo|production)$/u;

export default defineConfig(({ mode, command }) => {
  // OEM online dev keeps the committed default-brand carrier untouched and
  // gives this renderer only its own verified domain-named public token and
  // brand/edge values. Normal dev/build lifecycles have no OEM markers here.
  if (command === 'serve') {
    applyNewsOemDevSurfaceEnv({ configDir: __dirname });
  }
  const environment = resolveViteEnvironment(mode, process.env);
  // `''` so the committed non-`VITE_` `SDKWORK_ACCESS_TOKEN` carrier is readable.
  const env = loadEnv(mode, __dirname, '');
  const profileMode = PROFILE_MODE_PATTERN.test(mode ?? '') ? mode : undefined;
  // A provisioned token from a private secret source wins over the committed
  // profile value; the committed public application token is the fallback every
  // lifecycle carries (`IAM_CREDENTIAL_ENTRY_SPEC.md` section 4).
  const publicApplicationAccessToken =
    process.env.SDKWORK_ACCESS_TOKEN ?? env.SDKWORK_ACCESS_TOKEN;
  const outDir = resolveBrowserDistOutDir(resolveViteEnvironment(undefined, process.env));
  // Adaptive Web requires dependency-cache URLs to name their owning renderer;
  // an unlabeled node_modules/.vite cache is rejected with HTTP 410 at the
  // shared ingress, even though the direct renderer port appears healthy.
  const adaptiveRendererCacheLabel = path.basename(__dirname);

  return {
    cacheDir: path.resolve(__dirname, 'node_modules/.vite', adaptiveRendererCacheLabel),
    plugins: [
      // Every lifecycle, production included, must carry the public application
      // access token: the first credential-entry request is `accessTokenOnly` and
      // otherwise fails before dispatch with
      // "access-token-only request requires Access-Token before request dispatch".
      ...(profileMode
        ? [createSdkworkPublicApplicationAccessTokenVitePlugin({
          accessToken: publicApplicationAccessToken,
          environment,
          profileId: profileMode,
        })]
        : []),
      // Development-only, user-private handoff (`.sdkwork.local.env`,
      // `.env.<lifecycle>.bootstrap.local`). Returns `undefined` outside
      // development/test, so a production session never injects it.
      createSdkworkCredentialEntryBootstrapVitePlugin({
        accessToken: process.env.SDKWORK_ACCESS_TOKEN,
        environment,
        repoRoot: path.resolve(__dirname, '../..'),
      }),
      react(),
      createNewsPerformanceHtmlPlugin(),
      createNewsStaticChunkCycleGuardPlugin(),
      createNewsPrecompressPlugin(path.resolve(__dirname, outDir)),
    ],
    build: {
      outDir,
      emptyOutDir: true,
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            const normalizedId = id.replaceAll("\\", "/");
            if (
              normalizedId.includes("/node_modules/react/")
              || normalizedId.includes("/node_modules/react-dom/")
              || normalizedId.includes("/node_modules/scheduler/")
              || normalizedId.includes("/node_modules/use-sync-external-store/")
            ) {
              return "vendor-react";
            }
            return undefined;
          },
        },
      },
    },
    resolve: {
      dedupe: ["@sdkwork/sdk-common", "react", "react-dom"],
    },
    server: {
      host: "127.0.0.1",
      port: 3100,
      // `pnpm prod` selects a deployed edge and fans the API prefixes out
      // server-side (APP_ONLINE_DEV_SPEC.md section 2). Every other lifecycle runs
      // through the `sdkwork-app` development ingress, which owns its own fan-out,
      // so no Vite-side proxy is installed unless the session asked for one.
      proxy: createDevApiProxy(),
      // Editor/agent atomic writes create short-lived `.tmpdir` directories and
      // rename siblings (`*.TMP`); watching a locked temp file kills the dev
      // server on Windows with EBUSY, so the watcher only follows real sources.
      watch: { ignored: [...DEV_SERVER_WATCH_IGNORED] },
    },
  };
});
