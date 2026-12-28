import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

/**
 * Regression guards for the mini-program parity follow-ups documented in
 * `docs/quality/parity/MINI_PROGRAM_AUDIT.md`: safe-area spacing, press
 * feedback, detail replacement, pagination guards, and action projection.
 */

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function read(relative) {
  return readFileSync(join(root, relative), "utf8");
}

function walk(dir) {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const relative = `${dir}/${entry.name}`;
    return entry.isDirectory() ? walk(relative) : [relative];
  });
}

test("tab-root pages reserve only the tab bar height without stacking safe-area bottom", () => {
  const app = JSON.parse(read("src/app.json"));
  for (const tab of app.tabBar.list) {
    const page = tab.pagePath.replace(/\/index$/u, "");
    const markup = read(`src/${page}/index.wxml`);
    assert.match(markup, /nw-tabbar-space/u, `${page} misses tab bar spacing`);
    assert.doesNotMatch(
      markup,
      /nw-safe-bottom/u,
      `${page} stacks nw-safe-bottom over nw-tabbar-space`,
    );
  }
  assert.doesNotMatch(read("src/pages/settings/index.wxml"), /nw-safe-bottom/u);
});

test("every tappable mini-program control declares hover-class press feedback", () => {
  const files = walk("src").filter((file) => file.endsWith(".wxml"));
  for (const file of files) {
    const markup = read(file);
    const tags = markup.match(/<(?:view|text|image|scroll-view)\b[^>]*>/gs) ?? [];
    for (const tag of tags) {
      if (!/(?:bind|catch)tap=/.test(tag)) continue;
      assert.match(
        tag,
        /hover-class="is-pressed"/u,
        `${file} has a tappable tag without hover-class: ${tag.slice(0, 120)}`,
      );
    }
  }
});

test("every tappable mini-program control exposes button semantics and accessible names", () => {
  const files = walk("src").filter((file) => file.endsWith(".wxml"));
  for (const file of files) {
    const markup = read(file);
    const tags = markup.match(/<(?:view|text|image|scroll-view)\b[^>]*>/gs) ?? [];
    for (const tag of tags) {
      if (!/(?:bind|catch)tap=/.test(tag)) continue;
      assert.match(
        tag,
        /aria-role="[^"]+"/u,
        `${file} has a tappable tag without aria-role: ${tag.slice(0, 120)}`,
      );
      assert.match(
        tag,
        /aria-label="[^"]+"/u,
        `${file} has a tappable tag without aria-label: ${tag.slice(0, 120)}`,
      );
    }
  }
});

test("article detail replaces related reading in place and guards duplicate comment paging", () => {
  const script = read("src/subpackages/news/pages/article/index.ts");
  assert.match(script, /openRelated\(event\) \{[\s\S]*?this\.setData\(\{[\s\S]*?articleId: id/u);
  assert.doesNotMatch(
    script.slice(script.indexOf("  openRelated(event) {"), script.indexOf("  replyToComment(event) {")),
    /navigateTo/u,
    "related reading must replace the current detail instead of pushing a page",
  );
  assert.match(
    script,
    /loadMoreComments\(\) \{[\s\S]*?commentLoadingMore[\s\S]*?return;/u,
    "load more comments must ignore taps while a page is already loading",
  );
  const markup = read("src/subpackages/news/pages/article/index.wxml");
  assert.match(markup, /aria-pressed="\{\{liked\}\}"/u);
  assert.match(markup, /aria-pressed="\{\{saved\}\}"/u);
  assert.match(markup, /aria-disabled="\{\{commentLoadingMore\}\}"/u);
});

test("settings projection keeps supported local actions and binds picker option indexes", () => {
  const script = read("src/pages/settings/index.ts");
  assert.match(script, /SUPPORTED_ACTION_SETTING_IDS/u);
  assert.match(script, /storage\.clear-cache/u);
  assert.match(script, /advanced\.reset/u);
  assert.match(script, /onAction\(event\)/u);
  assert.match(script, /optionIndex:/u);
  const markup = read("src/pages/settings/index.wxml");
  assert.match(markup, /value="\{\{item\.optionIndex\}\}"/u);
  assert.match(markup, /aria-label="\{\{item\.title\}\}"/u);
  assert.match(markup, /item\.kind === 'action'/u);
  assert.match(markup, /bindtap="onAction"/u);
  assert.match(markup, /正在加载设置…/u);
});

test("feed cards expose the recommendation reason and omit fabricated reading time", () => {
  const markup = read("src/pages/feed/index.wxml");
  assert.match(markup, /nw-card__reason/u);
  assert.match(markup, /wx:if="\{\{item\.readLabel\}\}"/u);
  assert.match(read("src/pages/feed/index.wxml"), /aria-expanded="\{\{searchOpen\}\}"/u);
  const viewModel = read("packages/sdkwork-news-mp-news/src/view-models.ts");
  assert.doesNotMatch(viewModel, /\?\? 3\}/u);
});
