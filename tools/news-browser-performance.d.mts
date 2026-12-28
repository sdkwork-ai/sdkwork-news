/**
 * Type declarations for `tools/news-browser-performance.mjs`.
 *
 * Shared by the PC and H5 Vite configs so both browser roots enforce the same
 * HTML boot shaping, precompressed sidecar emission, and static chunk cycle
 * guard (`APP_PERFORMANCE_ARCHITECTURE_SPEC.md` sections 4, 5, and 11).
 */

import type { Plugin } from "vite";

export declare function createNewsPerformanceHtmlPlugin(): Plugin;

export declare function createNewsPrecompressPlugin(outDir: string): Plugin;

export declare function createNewsStaticChunkCycleGuardPlugin(): Plugin;
