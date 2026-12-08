import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

import {
  formatProjectionReport,
  validateProjection,
} from "../scripts/lib/projection.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("route projection covers root and subpackage pages", () => {
  const result = validateProjection(root);
  assert.deepEqual(result.errors, []);
  assert.equal(result.routes.length, 7);
  assert.equal(result.app.tabBar.list.length, 4);
  assert.match(formatProjectionReport(result), /subpackage pages: 1/u);
});

test("every tab declares a filled and outline icon pair", () => {
  const { app } = validateProjection(root);
  for (const tab of app.tabBar.list) {
    assert.ok(tab.iconPath);
    assert.ok(tab.selectedIconPath);
    assert.notEqual(tab.iconPath, tab.selectedIconPath);
  }
});

test("every tab ships theme and accent aware icon files", () => {
  const source = readFileSync(
    resolve(root, "packages/sdkwork-news-mp-shell/src/navigation/tabs.ts"),
    "utf8",
  );
  const iconFiles = [...source.matchAll(/iconFile: "([a-z-]+)"/gu)]
    .map((match) => match[1]);
  assert.equal(iconFiles.length, 4);
  const accents = ["amber", "blue", "cyan", "emerald", "violet"];
  for (const accent of accents) {
    assert.ok(
      source.includes(`"${accent}"`),
      `accent ${accent} is not declared in the tab shell`,
    );
  }
  for (const icon of iconFiles) {
    for (const path of [
      `${icon}.png`,
      `${icon}-dark.png`,
      ...accents.flatMap((accent) => [
        `${icon}-active-${accent}.png`,
        `${icon}-active-${accent}-dark.png`,
      ]),
    ]) {
      assert.ok(
        existsSync(resolve(root, "src/assets/tabbar", path)),
        `missing tab icon ${path}`,
      );
    }
  }
});

test("system dark mode is declared through theme.json", () => {
  const { app } = validateProjection(root);
  assert.equal(app.darkmode, true);
  assert.equal(app.themeLocation, "theme.json");
  const theme = JSON.parse(readFileSync(resolve(root, "src/theme.json"), "utf8"));
  assert.equal(theme.light.backgroundColor, "#f3f6fc");
  assert.equal(theme.dark.backgroundColor, "#151517");
});
