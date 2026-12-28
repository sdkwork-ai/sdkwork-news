/**
 * Browser page-load performance helpers shared by the News PC and H5 Vite
 * builds.
 *
 * Authority: APP_PERFORMANCE_ARCHITECTURE_SPEC.md sections 3, 4, 5, and 11,
 * PERFORMANCE_SPEC.md section 4, FRONTEND_CODE_SPEC.md section 7.
 */

import fs from "node:fs";
import path from "node:path";
import {
  brotliCompressSync,
  brotliDecompressSync,
  gunzipSync,
  gzipSync,
} from "node:zlib";

const PRECOMPRESS_FILE_PATTERN = /\.(?:js|mjs|css|html|json|svg)$/u;
const PRECOMPRESS_MIN_BYTES = 1024;

/**
 * Shape the production HTML document for first-screen performance:
 * - defer non-critical credential bootstrap scripts;
 * - request high fetch priority for the module entry script;
 * - preload the runtime environment document in parallel with the entry.
 *
 * @returns {import("vite").Plugin}
 */
export function createNewsPerformanceHtmlPlugin() {
  return {
    name: "news-performance-html",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        let output = html.replace(
          /<script\s+src="(\/credential-entry-bootstrap-[^"]+\.js)"><\/script>/gu,
          '<script defer src="$1"></script>',
        );
        output = output.replace(
          /<script\s+type="module"\s+crossorigin\s+src="([^"]+)"><\/script>/gu,
          '<script type="module" crossorigin fetchpriority="high" src="$1"></script>',
        );
        if (!/<link[^>]+rel="preload"[^>]+runtime-env\.json/u.test(output)) {
          output = output.replace(
            "</head>",
            '    <link rel="preload" as="fetch" href="/runtime-env.json" crossorigin="use-credentials" />\n  </head>',
          );
        }
        return output;
      },
    },
  };
}

/**
 * Emit and verify `.gz` and `.br` sidecars for emitted static payloads so the
 * edge can serve precompressed immutable assets without per-request CPU work.
 *
 * @param {string} outDir absolute build output directory.
 * @returns {import("vite").Plugin}
 */
export function createNewsPrecompressPlugin(outDir) {
  return {
    name: "news-precompress-sidecars",
    apply: "build",
    closeBundle: {
      order: "post",
      handler() {
        const root = path.resolve(outDir);
        if (!fs.existsSync(root)) {
          return;
        }
        for (const filePath of collectFiles(root)) {
          if (!PRECOMPRESS_FILE_PATTERN.test(filePath)) {
            continue;
          }
          const bytes = fs.readFileSync(filePath);
          if (bytes.length < PRECOMPRESS_MIN_BYTES) {
            continue;
          }
          const gzip = gzipSync(bytes, { level: 9 });
          const brotli = brotliCompressSync(bytes);
          if (
            !gunzipSync(gzip).equals(bytes)
            || !brotliDecompressSync(brotli).equals(bytes)
          ) {
            throw new Error(
              `precompressed sidecar verification failed for ${path.relative(root, filePath)}`,
            );
          }
          fs.writeFileSync(`${filePath}.gz`, gzip);
          fs.writeFileSync(`${filePath}.br`, brotli);
        }
      },
    },
  };
}

/**
 * Fail the production build when emitted chunks contain a static import cycle;
 * a cycle would force lazy routes back into the initial entry graph.
 *
 * @returns {import("vite").Plugin}
 */
export function createNewsStaticChunkCycleGuardPlugin() {
  return {
    name: "news-static-chunk-cycle-guard",
    apply: "build",
    generateBundle(_options, bundle) {
      const graph = new Map();
      for (const output of Object.values(bundle)) {
        if (output.type !== "chunk") {
          continue;
        }
        graph.set(output.fileName, output.imports);
      }
      const visiting = new Set();
      const visited = new Set();
      const stack = [];
      const visit = (name) => {
        if (visited.has(name)) {
          return;
        }
        if (visiting.has(name)) {
          const start = stack.indexOf(name);
          const cycle = [...stack.slice(start), name];
          throw new Error(`static chunk import cycle detected: ${cycle.join(" -> ")}`);
        }
        visiting.add(name);
        stack.push(name);
        for (const imported of graph.get(name) ?? []) {
          if (graph.has(imported)) {
            visit(imported);
          }
        }
        stack.pop();
        visiting.delete(name);
        visited.add(name);
      };
      for (const name of graph.keys()) {
        visit(name);
      }
    },
  };
}

function collectFiles(directory) {
  const files = [];
  const stack = [directory];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
      } else if (entry.isFile()) {
        files.push(fullPath);
      }
    }
  }
  return files;
}
