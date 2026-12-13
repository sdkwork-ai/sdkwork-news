import type { NewsPcWorkspaceTab } from "./types.ts";

/** Locales the desktop workspace shell ships copy for. */
export type NewsPcShellLocale = "zh-CN" | "en-US";

export interface NewsPcShellNavigationMessages {
  readonly avatarTitle: string;
  readonly navAria: string;
  readonly settings: string;
  readonly tabs: Readonly<Record<NewsPcWorkspaceTab, string>>;
}

export interface NewsPcBootstrapMessages {
  readonly failureBody: string;
  readonly failureTitle: string;
  readonly startupMark: string;
  readonly startupSubtitle: string;
  readonly startupTitle: string;
  readonly title: string;
}

export interface NewsPcShellMessages {
  readonly boot: NewsPcBootstrapMessages;
  readonly shell: NewsPcShellNavigationMessages;
}
