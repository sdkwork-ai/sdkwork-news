import { render, screen } from "@testing-library/react";
import { vi } from "vitest";

import {
  NewsH5Shell,
  resolveNewsH5ShellLocale,
  resolveNewsH5ShellMessages,
} from "../src/index.tsx";

describe("H5 shell i18n", () => {
  it("resolves simplified Chinese for every Chinese variant and English otherwise", () => {
    expect(resolveNewsH5ShellLocale("zh-HK")).toBe("zh-CN");
    expect(resolveNewsH5ShellLocale("en-US")).toBe("en-US");
    expect(resolveNewsH5ShellLocale(undefined)).toBe("en-US");
  });

  it("keeps the Chinese chrome when no locale is supplied", () => {
    expect(resolveNewsH5ShellMessages(undefined).shell.tabs.news).toBe("首页");
    expect(resolveNewsH5ShellMessages("zh-CN").boot.startupSubtitle).toBe(
      "正在为你准备今日资讯",
    );
  });

  it("renders localized tab-bar copy for en-US", () => {
    render(
      <NewsH5Shell activeTab="news" locale="en-US" onTabChange={vi.fn()}>
        <p>content</p>
      </NewsH5Shell>,
    );

    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Home" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Picks" })).toBeInTheDocument();
  });

  it("renders localized tab-bar copy for zh-CN", () => {
    render(
      <NewsH5Shell activeTab="news" locale="zh-CN" onTabChange={vi.fn()}>
        <p>content</p>
      </NewsH5Shell>,
    );

    expect(screen.getByRole("navigation", { name: "主导航" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "首页" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "精选" })).toBeInTheDocument();
  });
});
