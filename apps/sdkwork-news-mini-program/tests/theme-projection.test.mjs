import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

/**
 * Guards the mini-program theme projection (baseline §1.1, §3.1, §4.9):
 * - every page root carries the theme + accent class bindings;
 * - the tab bar is the custom component and syncs theme and selection;
 * - no page markup hard-codes the previous brand palette.
 */

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function readJson(path) {
  return JSON.parse(readFileSync(join(root, path), "utf8"));
}

function read(relative) {
  return readFileSync(join(root, relative), "utf8");
}

function pageFiles(app) {
  const files = (app.pages ?? []).map((page) => `src/${page}`);
  for (const subpackage of app.subpackages ?? []) {
    for (const page of subpackage.pages ?? []) {
      files.push(`src/${subpackage.root}/${page}`);
    }
  }
  return files;
}

test("every page root binds the theme and accent classes", () => {
  const app = readJson("src/app.json");
  const pages = pageFiles(app);
  assert.ok(pages.length >= 7, "expected the projected page set");
  for (const page of pages) {
    const markup = read(`${page}.wxml`);
    assert.match(markup, /\{\{themeClass\}\}/u, `${page}.wxml must bind themeClass`);
    assert.match(markup, /\{\{accentClass\}\}/u, `${page}.wxml must bind accentClass`);
    assert.match(
      markup,
      /class="[^"]*\bnw-page\b/u,
      `${page}.wxml root must use the shared page class`,
    );
  }
});

test("pages resolve the theme from the shared chrome helper", () => {
  const app = readJson("src/app.json");
  for (const page of pageFiles(app)) {
    const script = read(`${page}.ts`);
    assert.match(
      script,
      /applyNewsMiniProgramTheme/u,
      `${page}.ts must apply the persisted theme`,
    );
  }
});

test("the tab bar is custom and keeps the four existing tabs", () => {
  const app = readJson("src/app.json");
  assert.equal(app.tabBar.custom, true);
  assert.equal(app.tabBar.list.length, 4);
  assert.deepEqual(
    app.tabBar.list.map((tab) => tab.text),
    ["首页", "热榜", "专题", "我的"],
  );
  assert.equal(app.tabBar.selectedColor, "#1d4ed8");

  const componentJson = readJson("src/custom-tab-bar/index.json");
  assert.equal(componentJson.component, true);
  const markup = read("src/custom-tab-bar/index.wxml");
  assert.match(markup, /wx:for="\{\{tabs\}\}"/u);
  assert.match(markup, /\{\{themeClass\}\} \{\{accentClass\}\}/u);
  const script = read("src/custom-tab-bar/index.ts");
  for (const label of ["首页", "热榜", "专题", "我的"]) {
    assert.match(script, new RegExp(`"${label}"`, "u"));
  }
});

test("tab-root pages sync the tab bar selection", () => {
  const app = readJson("src/app.json");
  const tabPages = app.tabBar.list.map((tab) => `src/${tab.pagePath.replace(/\/index$/u, "")}`);
  tabPages.forEach((page, index) => {
    const script = read(`${page}/index.ts`);
    assert.match(script, /syncNewsMiniProgramTabBar\(this, /u);
    const direct = script.includes(`syncNewsMiniProgramTabBar(this, ${index})`);
    const viaConstant = new RegExp(`_TAB_INDEX = ${index};`, "u").test(script)
      && /syncNewsMiniProgramTabBar\(this, [A-Z_]+_TAB_INDEX\)/u.test(script);
    assert.ok(
      direct || viaConstant,
      `${page} must select tab index ${index}`,
    );
  });
});

test("no page markup hard-codes the legacy brand colour", () => {
  const app = readJson("src/app.json");
  for (const page of pageFiles(app)) {
    const markup = read(`${page}.wxml`).toLowerCase();
    assert.ok(!markup.includes("#e63b2e"), `${page}.wxml keeps the legacy red`);
  }
});

test("documented parity report exists", () => {
  const report = resolve(root, "../../docs/quality/parity/MINI_PROGRAM_PARITY_REPORT.md");
  assert.ok(existsSync(report), "mini-program parity report is missing");
  const content = readFileSync(report, "utf8");
  assert.match(content, /逐屏对照/u);
  assert.match(content, /偏差清单/u);
});
