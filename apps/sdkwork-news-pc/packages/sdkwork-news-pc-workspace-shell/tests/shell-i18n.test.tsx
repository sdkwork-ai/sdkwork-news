import { render, screen } from "@testing-library/react";
import { vi } from "vitest";

import {
  NewsPcWorkspaceShell,
  resolveNewsPcShellLocale,
  resolveNewsPcShellMessages,
} from "../src/index.tsx";

describe("PC workspace shell i18n", () => {
  it("resolves simplified Chinese for every Chinese variant and English otherwise", () => {
    expect(resolveNewsPcShellLocale("zh-TW")).toBe("zh-CN");
    expect(resolveNewsPcShellLocale("zh-Hans-CN")).toBe("zh-CN");
    expect(resolveNewsPcShellLocale("en-GB")).toBe("en-US");
    expect(resolveNewsPcShellLocale(undefined)).toBe("en-US");
  });

  it("keeps the Chinese chrome when no locale is supplied", () => {
    expect(resolveNewsPcShellMessages(undefined).shell.tabs.news).toBe("首页");
    expect(resolveNewsPcShellMessages("zh-CN").boot.startupMark).toBe("头");
  });

  it("renders localized navigation copy for en-US", () => {
    render(
      <NewsPcWorkspaceShell activeTab="news" locale="en-US" onTabChange={vi.fn()}>
        <p>content</p>
      </NewsPcWorkspaceShell>,
    );

    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Home" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Assistant" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Settings" })).toBeInTheDocument();
    expect(screen.getByText("content")).toBeInTheDocument();
  });

  it("renders localized navigation copy for zh-CN", () => {
    render(
      <NewsPcWorkspaceShell activeTab="news" locale="zh-CN" onTabChange={vi.fn()}>
        <p>content</p>
      </NewsPcWorkspaceShell>,
    );

    expect(screen.getByRole("navigation", { name: "主导航" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "首页" })).toBeInTheDocument();
    expect(screen.getByText("content")).toBeInTheDocument();
  });

  it("renders no top header banner above the workspace", () => {
    render(
      <NewsPcWorkspaceShell activeTab="news" locale="zh-CN" onTabChange={vi.fn()}>
        <p>content</p>
      </NewsPcWorkspaceShell>,
    );

    expect(screen.queryByRole("banner")).not.toBeInTheDocument();
    expect(document.querySelector(".news-pc-titlebar")).toBeNull();
  });
});
