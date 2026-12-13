/**
 * Desktop workspace-shell message registry (thin aggregator).
 *
 * Authored copy lives in the locale fragments next to this file; this module
 * only normalizes the active locale and composes the registry.
 */
import { newsPcBootstrapMessagesEnUs } from "./en-US/news/bootstrap/startup.ts";
import { newsPcNavigationMessagesEnUs } from "./en-US/news/shell/navigation.ts";
import type {
  NewsPcShellLocale,
  NewsPcShellMessages,
} from "../i18n-types.ts";
import { newsPcBootstrapMessagesZhCn } from "./zh-CN/news/bootstrap/startup.ts";
import { newsPcNavigationMessagesZhCn } from "./zh-CN/news/shell/navigation.ts";

export type {
  NewsPcBootstrapMessages,
  NewsPcShellLocale,
  NewsPcShellMessages,
  NewsPcShellNavigationMessages,
} from "../i18n-types.ts";

const NEWS_PC_SHELL_MESSAGES: Readonly<
  Record<NewsPcShellLocale, NewsPcShellMessages>
> = Object.freeze({
  "en-US": {
    boot: newsPcBootstrapMessagesEnUs,
    shell: newsPcNavigationMessagesEnUs,
  },
  "zh-CN": {
    boot: newsPcBootstrapMessagesZhCn,
    shell: newsPcNavigationMessagesZhCn,
  },
});

/** Normalizes any incoming locale tag onto the shell's copy set. */
export function resolveNewsPcShellLocale(
  locale?: string | null,
): NewsPcShellLocale {
  return typeof locale === "string" && locale.toLowerCase().startsWith("zh")
    ? "zh-CN"
    : "en-US";
}

/**
 * Resolves the shell catalog. The `zh-CN` copy is the app default, so an
 * omitted locale keeps the historical Chinese chrome.
 */
export function resolveNewsPcShellMessages(
  locale?: string | null,
): NewsPcShellMessages {
  if (!locale) {
    return NEWS_PC_SHELL_MESSAGES["zh-CN"];
  }
  return NEWS_PC_SHELL_MESSAGES[resolveNewsPcShellLocale(locale)];
}
