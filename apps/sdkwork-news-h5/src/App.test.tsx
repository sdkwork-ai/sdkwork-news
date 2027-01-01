import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import App from "./App";

afterEach(() => {
  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}${window.location.search}`,
  );
});

function renderApp() {
  return render(
    <App
      accountDemoMode
      aiStoreDemoMode
      assistantDemoMode
      initialLocale="zh-CN"
      newsDemoMode
    />,
  );
}

describe("News H5 shell navigation", () => {
  it("opens on the news home and hides the tab bar on assistant conversations", async () => {
    renderApp();

    expect(screen.getByRole("navigation", { name: "主导航" })).toBeTruthy();
    expect(await screen.findByRole("navigation", { name: "新闻分类" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "助手" }));
    fireEvent.click(await screen.findByRole("button", { name: /市场雷达/ }));

    await waitFor(() => {
      expect(screen.queryByRole("navigation", { name: "主导航" })).toBeNull();
    });
    fireEvent.click(screen.getByTitle("返回"));

    await waitFor(() => {
      expect(screen.getByRole("navigation", { name: "主导航" })).toBeTruthy();
    });
  });

  it("hides the tab bar on news details and restores it on back", async () => {
    renderApp();

    fireEvent.click(await screen.findByRole("button", {
      name: "阅读 从信息流到智能体：新闻阅读正在发生结构性变化",
    }));

    await waitFor(() => {
      expect(screen.getByRole("heading", {
        level: 1,
        name: "从信息流到智能体：新闻阅读正在发生结构性变化",
      })).toBeTruthy();
      expect(screen.queryByRole("navigation", { name: "主导航" })).toBeNull();
    });

    fireEvent.click(screen.getByRole("button", { name: "返回新闻列表" }));

    await waitFor(() => {
      expect(screen.getByRole("navigation", { name: "主导航" })).toBeTruthy();
    });
  });

  it("opens news search as a secondary route and restores the tab bar on back", async () => {
    renderApp();

    fireEvent.click(await screen.findByRole("button", { name: "搜索新闻" }));
    expect(await screen.findByRole("heading", { name: "热门话题" })).toBeTruthy();
    expect(screen.queryByRole("navigation", { name: "主导航" })).toBeNull();

    fireEvent.change(screen.getByRole("textbox", { name: "搜索新闻" }), {
      target: { value: "供应链" },
    });
    fireEvent.click(screen.getByRole("button", { name: "搜索" }));
    expect(screen.getByText("“供应链”的结果")).toBeTruthy();
    expect(screen.queryByRole("navigation", { name: "主导航" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "返回新闻列表" }));
    await waitFor(() => {
      expect(screen.getByRole("navigation", { name: "主导航" })).toBeTruthy();
      expect(screen.getByRole("navigation", { name: "新闻分类" })).toBeTruthy();
    });
  });

  it("restores news search through browser history", async () => {
    renderApp();

    fireEvent.click(await screen.findByRole("button", { name: "搜索新闻" }));
    expect(await screen.findByRole("heading", { name: "热门话题" })).toBeTruthy();
    expect(window.location.hash).toBe("#/news/search");

    act(() => window.history.back());
    await waitFor(() => {
      expect(screen.getByRole("navigation", { name: "主导航" })).toBeTruthy();
      expect(screen.getByRole("navigation", { name: "新闻分类" })).toBeTruthy();
    });

    act(() => window.history.forward());
    expect(await screen.findByRole("heading", { name: "热门话题" })).toBeTruthy();
    expect(screen.queryByRole("navigation", { name: "主导航" })).toBeNull();
  });

  it("hides the tab bar on account secondary pages and restores it on back", async () => {
    renderApp();

    fireEvent.click(screen.getByRole("button", { name: "我的" }));
    expect(screen.getByRole("navigation", { name: "主导航" })).toBeTruthy();
    fireEvent.click(await screen.findByRole("button", { name: /设置/ }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "设置" })).toBeTruthy();
      expect(screen.queryByRole("navigation", { name: "主导航" })).toBeNull();
    });

    fireEvent.click(screen.getByRole("button", { name: "返回" }));
    await waitFor(() => {
      expect(screen.getByRole("navigation", { name: "主导航" })).toBeTruthy();
    });
  });
});
