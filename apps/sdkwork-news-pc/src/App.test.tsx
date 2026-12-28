import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import App from "./App";

function renderApp(initialLocale: string) {
  return render(
    <App
      accountDemoMode
      aiStoreDemoMode
      assistantDemoMode
      initialLocale={initialLocale}
      newsDemoMode
    />,
  );
}

describe("News PC shell i18n", () => {
  it("renders the English chrome for a detected en-US locale", async () => {
    renderApp("en-US");

    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Home" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Assistant" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Settings" })).toBeTruthy();
    await screen.findByRole("navigation", { name: "新闻分类" });
  });

  it("renders the Chinese chrome for a detected zh-CN locale", async () => {
    renderApp("zh-CN");

    expect(screen.getByRole("navigation", { name: "主导航" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "首页" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "设置" })).toBeTruthy();
    await screen.findByRole("navigation", { name: "新闻分类" });
  });

  it("sets the localized document title", async () => {
    renderApp("en-US");
    expect(document.title).toBe("SDKWork News");
    await screen.findByRole("navigation", { name: "新闻分类" });
  });
});
