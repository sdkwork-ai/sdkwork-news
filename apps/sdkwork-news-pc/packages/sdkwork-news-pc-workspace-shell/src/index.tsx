import type { ReactNode } from "react";
import {
  Bot,
  Newspaper,
  Settings,
  ShoppingBag,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { resolveNewsPcShellMessages } from "./i18n/index.ts";
import type { NewsPcWorkspaceTab } from "./types.ts";
import "./styles.css";

export type { NewsPcWorkspaceTab } from "./types.ts";
export {
  resolveNewsPcShellLocale,
  resolveNewsPcShellMessages,
  type NewsPcBootstrapMessages,
  type NewsPcShellLocale,
  type NewsPcShellMessages,
  type NewsPcShellNavigationMessages,
} from "./i18n/index.ts";

export interface NewsPcWorkspaceShellProps {
  activeTab: NewsPcWorkspaceTab;
  children: ReactNode;
  /** Active locale tag; the shell resolves its own copy from it. */
  locale?: string;
  onTabChange(tab: NewsPcWorkspaceTab): void;
}

const TAB_ORDER: readonly NewsPcWorkspaceTab[] = [
  "news",
  "assistant",
  "store",
  "account",
];

const TAB_ICONS: Readonly<Record<NewsPcWorkspaceTab, LucideIcon>> = {
  account: UserRound,
  assistant: Bot,
  news: Newspaper,
  store: ShoppingBag,
};

export function NewsPcWorkspaceShell({
  activeTab,
  children,
  locale,
  onTabChange,
}: NewsPcWorkspaceShellProps) {
  const messages = resolveNewsPcShellMessages(locale);
  return <div className="news-pc-workspace">
    <div className="news-pc-workspace__body">
      <nav aria-label={messages.shell.navAria} className="news-pc-global-nav">
        <button className="news-pc-global-nav__avatar" onClick={() => onTabChange("account")} title={messages.shell.avatarTitle} type="button">林<span /></button>
        {TAB_ORDER.map((id) => {
          const Icon = TAB_ICONS[id];
          const label = messages.shell.tabs[id];
          return <button className={activeTab === id ? "is-active" : ""} onClick={() => onTabChange(id)} key={id} type="button" title={label}><Icon size={21} /><span>{label}</span></button>;
        })}
        <button className="news-pc-global-nav__settings" onClick={() => onTabChange("account")} type="button" title={messages.shell.settings}><Settings size={20} /><span>{messages.shell.settings}</span></button>
      </nav>
      <main className="news-pc-workspace__content">{children}</main>
    </div>
  </div>;
}

export default NewsPcWorkspaceShell;
