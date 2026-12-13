import type { NewsH5Tab } from "./types.ts";

/** Locales the H5 shell ships copy for. */
export type NewsH5ShellLocale = "zh-CN" | "en-US";

export interface NewsH5ShellNavigationMessages {
  readonly navAria: string;
  readonly tabs: Readonly<Record<NewsH5Tab, string>>;
}

export interface NewsH5BootstrapMessages {
  readonly failureBody: string;
  readonly failureTitle: string;
  readonly startupMark: string;
  readonly startupSubtitle: string;
  readonly startupTitle: string;
  readonly title: string;
}

export interface NewsH5ShellMessages {
  readonly boot: NewsH5BootstrapMessages;
  readonly shell: NewsH5ShellNavigationMessages;
}
