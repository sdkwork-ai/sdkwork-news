import "@testing-library/jest-dom/vitest";

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { NewsH5Settings } from "../src/index.ts";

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

describe("NewsH5Settings", () => {
  it("renders the shared mobile settings center with News catalog entries", async () => {
    render(<NewsH5Settings onBack={() => undefined} storage={createStorage()} />);

    expect(await screen.findByText("设置")).toBeTruthy();
    expect(screen.getByText("外观")).toBeTruthy();
    expect(screen.getByText("语言与地区")).toBeTruthy();
    expect(screen.getAllByText("通知").length).toBeGreaterThan(0);
    expect(screen.getAllByText("隐私").length).toBeGreaterThan(0);
  });

  it("applies a theme change through the shared runtime", async () => {
    const onThemeChange = vi.fn();
    render(
      <NewsH5Settings
        onBack={() => undefined}
        onThemeChange={onThemeChange}
        storage={createStorage()}
      />,
    );

    fireEvent.click(await screen.findByText("外观"));
    fireEvent.click(await screen.findByRole("button", { name: "主题" }));
    fireEvent.click(await screen.findByRole("radio", { name: "深色" }));
    expect(onThemeChange).toHaveBeenCalledWith({ accent: "blue", appearance: "dark" });
  });

  it("forwards action rows as navigation intents", async () => {
    const onAction = vi.fn();
    render(
      <NewsH5Settings
        onAction={onAction}
        onBack={() => undefined}
        storage={createStorage()}
      />,
    );

    fireEvent.click(await screen.findByText("账户安全"));
    fireEvent.click(await screen.findByText("登录设备"));
    expect(onAction).toHaveBeenCalledWith("open-devices");
  });
});
