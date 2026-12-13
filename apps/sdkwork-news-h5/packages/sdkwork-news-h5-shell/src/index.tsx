import type { ReactNode } from "react";
import { Bot, Compass, House, UserRound, type LucideIcon } from "lucide-react";
import { resolveNewsH5ShellMessages } from "./i18n/index.ts";
import type { NewsH5Tab } from "./types.ts";
import "./styles.css";

export type { NewsH5Tab } from "./types.ts";
export {
  resolveNewsH5ShellLocale,
  resolveNewsH5ShellMessages,
  type NewsH5BootstrapMessages,
  type NewsH5ShellLocale,
  type NewsH5ShellMessages,
  type NewsH5ShellNavigationMessages,
} from "./i18n/index.ts";

export interface NewsH5ShellProps {
  activeTab: NewsH5Tab;
  children: ReactNode;
  /** Active locale tag; the shell resolves its own copy from it. */
  locale?: string;
  onTabChange: (tab: NewsH5Tab) => void;
  showTabBar?: boolean;
}

const TAB_ORDER: readonly NewsH5Tab[] = [
  "news",
  "assistant",
  "store",
  "account",
];

const TAB_ICONS: Readonly<Record<NewsH5Tab, LucideIcon>> = {
  account: UserRound,
  assistant: Bot,
  news: House,
  store: Compass,
};

/**
 * Mobile shell for the news application. The tab bar is composed once from
 * the route table so secondary pages can hide it as a whole.
 */
export function NewsH5Shell({
  activeTab,
  children,
  locale,
  onTabChange,
  showTabBar = true,
}: NewsH5ShellProps) {
  const messages = resolveNewsH5ShellMessages(locale);
  return (
    <div className="news-h5-shell">
      <main>{children}</main>
      {showTabBar && (
        <nav aria-label={messages.shell.navAria}>
          {TAB_ORDER.map((id) => {
            const Icon = TAB_ICONS[id];
            const label = messages.shell.tabs[id];
            const selected = id === activeTab;
            return (
              <button
                aria-current={selected ? "page" : undefined}
                className={selected ? "is-active" : ""}
                key={id}
                onClick={() => onTabChange(id)}
                type="button"
              >
                <span className="news-h5-shell__icon">
                  <Icon
                    aria-hidden="true"
                    fill={selected ? "currentColor" : "none"}
                    size={20}
                    strokeWidth={selected ? 2.2 : 1.9}
                  />
                </span>
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}

export default NewsH5Shell;
