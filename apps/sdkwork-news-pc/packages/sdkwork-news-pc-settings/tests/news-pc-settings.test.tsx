import "@testing-library/jest-dom/vitest";

import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { NewsPcSettings } from "../src/index.ts";

function createStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    removeItem: (key: string) => {
      values.delete(key);
    },
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
}

describe("NewsPcSettings", () => {
  it("renders the shared desktop settings center with News sections", async () => {
    render(<NewsPcSettings storage={createStorage()} />);

    expect(await screen.findByRole("heading", { name: "设置" })).toBeTruthy();
    expect(screen.getByText("外观")).toBeTruthy();
    expect(screen.getByText("语言与地区")).toBeTruthy();
    expect(screen.getAllByText("通知").length).toBeGreaterThan(0);
    expect(screen.getAllByText("隐私").length).toBeGreaterThan(0);
  });

  it("applies a theme change through the shared runtime", async () => {
    const onThemeChange = vi.fn();
    render(<NewsPcSettings onThemeChange={onThemeChange} storage={createStorage()} />);

    fireEvent.click(await screen.findByRole("button", { name: /外观/ }));
    fireEvent.change(await screen.findByLabelText("主题"), { target: { value: "dark" } });
    
    expect(onThemeChange).toHaveBeenCalledWith({ accent: "blue", appearance: "dark" });
  });

  it("forwards action rows as navigation intents", async () => {
    const onAction = vi.fn();
    render(<NewsPcSettings onAction={onAction} storage={createStorage()} />);

    fireEvent.click(await screen.findByRole("button", { name: /账户安全/ }));
    const devices = await screen.findByRole("button", { name: /登录设备/ });
    fireEvent.click(within(devices).getByText("登录设备"));
    expect(onAction).toHaveBeenCalledWith("open-devices");
  });

  it("reports a language change as an explicit pick", async () => {
    const onLanguageChange = vi.fn();
    render(
      <NewsPcSettings
        onLanguageChange={onLanguageChange}
        storage={createStorage()}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: /语言与地区/ }));
    fireEvent.change(await screen.findByLabelText("界面语言"), {
      target: { value: "en-US" },
    });

    expect(onLanguageChange).toHaveBeenCalledWith("en-US", { explicit: true });
  });
});
