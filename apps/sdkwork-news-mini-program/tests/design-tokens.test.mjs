import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

/**
 * Guards the H5 design-token parity contract (baseline §1.1-§1.4):
 * `src/app.wxss` must carry the same `--nw-*` names and values as the H5
 * `theme.css` snapshot in the baseline, for both themes and all five accents.
 * The authored table lives in `packages/sdkwork-news-mp-commons/src/theme.ts`
 * and must agree with the stylesheet that actually paints.
 */

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const appWxss = readFileSync(join(root, "src/app.wxss"), "utf8");
const themeTs = readFileSync(
  join(root, "packages/sdkwork-news-mp-commons/src/theme.ts"),
  "utf8",
);

const LEGACY_COLORS = ["#e63b2e", "#f4f5f2", "#171b18", "#fbfcfa", "#8a928c", "#fff1ef"];

/** Splits a wxss file into `selector { body }` blocks (comments stripped). */
function parseBlocks(source) {
  const withoutComments = source.replace(/\/\*[\s\S]*?\*\//gu, "");
  const blocks = [];
  const pattern = /([^{}]+)\{([^{}]*)\}/gu;
  let match = pattern.exec(withoutComments);
  while (match) {
    const selector = match[1].trim().replace(/\s+/gu, " ");
    blocks.push({ body: match[2], selector });
    match = pattern.exec(withoutComments);
  }
  return blocks;
}

/** Collects `--nw-*: value` declarations from a block body. */
function declarations(body) {
  const found = new Map();
  const pattern = /(--nw-[a-z0-9-]+)\s*:\s*([^;]+);/gu;
  let match = pattern.exec(body);
  while (match) {
    found.set(match[1], match[2].trim());
    match = pattern.exec(body);
  }
  return found;
}

function blockFor(selector) {
  const block = parseBlocks(appWxss).find((entry) => entry.selector === selector);
  assert.ok(block, `missing wxss block for selector ${selector}`);
  return declarations(block.body);
}

test("stylesheet carries every token declared in the authored table", () => {
  const declared = new Set();
  for (const block of parseBlocks(appWxss)) {
    for (const name of declarations(block.body).keys()) {
      declared.add(name);
    }
  }
  const tableTokens = [...themeTs.matchAll(/"(--nw-[a-z0-9-]+)"\s*:\s*"([^"]+)"/gu)];
  assert.ok(tableTokens.length > 100, "token table should declare the full palette");
  const pairs = new Set(tableTokens.map(([, name]) => name));
  for (const name of pairs) {
    assert.ok(declared.has(name), `app.wxss must declare ${name}`);
  }
});

test("every authored token value is painted by the stylesheet", () => {
  const painted = new Set();
  for (const block of parseBlocks(appWxss)) {
    for (const [name, value] of declarations(block.body)) {
      painted.add(`${name}: ${value.replace(/\s+/gu, "")}`);
    }
  }
  const tableTokens = [...themeTs.matchAll(/"(--nw-[a-z0-9-]+)"\s*:\s*"([^"]+)"/gu)];
  for (const [, name, value] of tableTokens) {
    const normalized = `${name}: ${value.replace(/\s+/gu, "")}`;
    assert.ok(
      painted.has(normalized),
      `app.wxss is missing ${name}: ${value} (declared in theme.ts)`,
    );
  }
});

test("light defaults match the H5 light column", () => {
  const light = blockFor("page");
  assert.equal(light.get("--nw-bg"), "#f3f6fc");
  assert.equal(light.get("--nw-surface"), "#ffffff");
  assert.equal(light.get("--nw-accent"), "#1d4ed8");
  assert.equal(light.get("--nw-accent-solid"), "#2563eb");
  assert.equal(light.get("--nw-ink"), "#0e1a2c");
  assert.equal(light.get("--nw-faint"), "#8b99ac");
  assert.equal(light.get("--nw-surface-glass"), "rgba(255,255,255,0.96)");
});

test("dark block matches the H5 dark column", () => {
  const dark = blockFor(".nw-theme-dark");
  assert.equal(dark.get("--nw-bg"), "#151517");
  assert.equal(dark.get("--nw-surface"), "#1c1c1f");
  assert.equal(dark.get("--nw-ink"), "#f3f3f5");
  assert.equal(dark.get("--nw-faint"), "#7c7f88");
  assert.equal(dark.get("--nw-hero-overlay"), "rgba(6,6,7,0.94)");
});

test("dark accent-solid stays identical to the light swatch (baseline §1.3)", () => {
  for (const accent of ["blue", "cyan", "violet", "emerald", "amber"]) {
    const light = blockFor(`.nw-accent-${accent}`);
    const dark = blockFor(`.nw-theme-dark.nw-accent-${accent}`);
    assert.ok(light.get("--nw-accent"), `${accent} light accent missing`);
    assert.ok(dark.get("--nw-accent"), `${accent} dark accent missing`);
    if (accent === "blue") {
      assert.notEqual(
        light.get("--nw-accent-solid"),
        dark.get("--nw-accent-solid"),
        "blue is the one accent whose solid differs between themes",
      );
      continue;
    }
    assert.equal(
      dark.get("--nw-accent-solid"),
      light.get("--nw-accent-solid"),
      `${accent} keeps the light solid in dark mode`,
    );
  }
});

test("five accents are declared for both themes", () => {
  for (const accent of ["blue", "cyan", "violet", "emerald", "amber"]) {
    assert.ok(blockFor(`.nw-accent-${accent}`));
    assert.ok(blockFor(`.nw-theme-dark.nw-accent-${accent}`));
  }
});

test("no page stylesheet keeps the previous brand palette", () => {
  const files = [
    "src/app.wxss",
    ...["feed", "ranking", "topics", "profile", "settings", "search"].map(
      (page) => `src/pages/${page}/index.wxss`,
    ),
    "src/subpackages/news/pages/article/index.wxss",
    "src/custom-tab-bar/index.wxss",
  ];
  for (const file of files) {
    const source = readFileSync(join(root, file), "utf8").toLowerCase();
    for (const legacy of LEGACY_COLORS) {
      assert.ok(
        !source.includes(legacy),
        `${file} still hard-codes the legacy colour ${legacy}`,
      );
    }
  }
});
