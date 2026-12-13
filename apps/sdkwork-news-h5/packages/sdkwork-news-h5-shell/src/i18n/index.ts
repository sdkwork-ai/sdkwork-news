/**
 * H5 shell message registry (thin aggregator).
 *
 * Authored copy lives in the locale fragments next to this file; this module
 * only normalizes the active locale and composes the registry.
 */
import { newsH5BootstrapMessagesEnUs } from "./en-US/news/bootstrap/startup.ts";
import { newsH5NavigationMessagesEnUs } from "./en-US/news/shell/navigation.ts";
import type {
  NewsH5ShellLocale,
  NewsH5ShellMessages,
} from "../i18n-types.ts";
import { newsH5BootstrapMessagesZhCn } from "./zh-CN/news/bootstrap/startup.ts";
import { newsH5NavigationMessagesZhCn } from "./zh-CN/news/shell/navigation.ts";

export type {
  NewsH5BootstrapMessages,
  NewsH5ShellLocale,
  NewsH5ShellMessages,
  NewsH5ShellNavigationMessages,
} from "../i18n-types.ts";

const NEWS_H5_SHELL_MESSAGES: Readonly<
  Record<NewsH5ShellLocale, NewsH5ShellMessages>
> = Object.freeze({
  "en-US": {
    boot: newsH5BootstrapMessagesEnUs,
    shell: newsH5NavigationMessagesEnUs,
  },
  "zh-CN": {
    boot: newsH5BootstrapMessagesZhCn,
    shell: newsH5NavigationMessagesZhCn,
  },
});

/** Normalizes any incoming locale tag onto the shell's copy set. */
export function resolveNewsH5ShellLocale(
  locale?: string | null,
): NewsH5ShellLocale {
  return typeof locale === "string" && locale.toLowerCase().startsWith("zh")
    ? "zh-CN"
    : "en-US";
}

/**
 * Resolves the shell catalog. The `zh-CN` copy is the app default, so an
 * omitted locale keeps the historical Chinese chrome.
 */
export function resolveNewsH5ShellMessages(
  locale?: string | null,
): NewsH5ShellMessages {
  if (!locale) {
    return NEWS_H5_SHELL_MESSAGES["zh-CN"];
  }
  return NEWS_H5_SHELL_MESSAGES[resolveNewsH5ShellLocale(locale)];
}
