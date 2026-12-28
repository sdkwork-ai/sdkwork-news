import { type FormEvent, useEffect, useState } from "react";
import {
  LoaderCircle,
  LogIn,
  RefreshCw,
  Shield,
  UserRound,
} from "lucide-react";
import {
  useNewsAccountController,
  type NewsAccountTheme,
} from "@sdkwork/news-account-react";
import { NewsH5Settings } from "@sdkwork/news-h5-settings";
import type {
  NewsAccountProfile,
  NewsAccountService,
} from "@sdkwork/news-account-service";
import type { NewsLanguageChangeContext } from "@sdkwork/news-settings";
import {
  NewsH5AccountDetail,
  type NewsH5AccountPage,
} from "./account-detail.js";
import {
  type NewsH5AccountStorage,
  useNewsH5AccountLocalState,
} from "./account-local-state.js";
import { NewsH5AccountOverview } from "./account-overview.js";
import { useResolvedAppearance } from "./use-resolved-appearance.js";
import "./styles.css";

export interface NewsH5AccountProps {
  demoMode?: boolean;
  /** Active locale tag resolved by the application bootstrap. */
  locale?: string;
  onLanguageChange?(locale: string, context: NewsLanguageChangeContext): void;
  onSecondaryPageChange?(value: boolean): void;
  onThemeChange?(theme: NewsAccountTheme): void;
  service?: NewsAccountService;
  storage?: NewsH5AccountStorage;
}

const DEMO_PROFILE: NewsAccountProfile = {
  displayName: "林然",
  email: "linran@sdkwork.com",
  id: "demo-user",
  username: "linran",
};

const SETTINGS_ACTION_PAGES: Readonly<Record<string, NewsH5AccountPage>> = {
  "open-about": "about",
  "open-account-security": "security",
  "open-devices": "devices",
  "open-help": "help",
  "open-offline-downloads": "offline",
  "open-privacy-policy": "about",
  "open-profile": "profile",
  "open-saved": "saved",
  "open-subscription": "subscription",
  "open-terms": "about",
  "open-usage": "usage",
};

export function NewsH5Account({
  demoMode = false,
  locale = "zh-CN",
  onLanguageChange,
  onSecondaryPageChange,
  onThemeChange,
  service,
  storage,
}: NewsH5AccountProps) {
  const controller = useNewsAccountController(service);
  const local = useNewsH5AccountLocalState(storage, demoMode);
  const appearance = useResolvedAppearance();
  const [activePage, setActivePage] = useState<NewsH5AccountPage>();
  const [returnToSettings, setReturnToSettings] = useState(false);
  const [demoSignedOut, setDemoSignedOut] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => () => onSecondaryPageChange?.(false), [onSecondaryPageChange]);

  const openPage = (page: NewsH5AccountPage) => {
    setReturnToSettings(false);
    setActivePage(page);
    onSecondaryPageChange?.(true);
  };
  const closePage = () => {
    if (returnToSettings) {
      setReturnToSettings(false);
      setActivePage("settings");
      return;
    }
    setActivePage(undefined);
    onSecondaryPageChange?.(false);
  };

  if (activePage === "settings") {
    return <NewsH5Settings
      locale={locale}
      onAction={(action) => {
        if (action === "sign-out") {
          setReturnToSettings(false);
          setActivePage(undefined);
          if (demoMode) {
            setDemoSignedOut(true);
          } else {
            void controller.logout();
          }
          return;
        }
        const target = SETTINGS_ACTION_PAGES[action];
        if (!target) {
          return;
        }
        setReturnToSettings(true);
        setActivePage(target);
        onSecondaryPageChange?.(true);
      }}
      onBack={closePage}
      onLanguageChange={onLanguageChange}
      onThemeChange={onThemeChange}
      storage={storage}
      version="0.1.0"
    />;
  }

  if (activePage) {
    const profile = demoMode
      ? { ...DEMO_PROFILE, displayName: local.state.demoDisplayName }
      : controller.profile;
    if (profile) {
      return <NewsH5AccountDetail
        controller={controller}
        demoMode={demoMode}
        local={local}
        onBack={closePage}
        page={activePage}
        profile={profile}
        service={service}
      />;
    }
  }

  if (demoMode && !demoSignedOut) {
    return <NewsH5AccountOverview
      demoMode
      localState={local.state}
      logoutPending={false}
      onLogout={() => setDemoSignedOut(true)}
      onOpen={openPage}
      profile={DEMO_PROFILE}
    />;
  }

  if (!demoMode && controller.status === "authenticated" && controller.profile) {
    return <NewsH5AccountOverview
      demoMode={false}
      localState={local.state}
      logoutPending={controller.logoutPending}
      onLogout={() => void controller.logout()}
      onOpen={openPage}
      profile={controller.profile}
    />;
  }

  const submitLogin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (demoMode) {
      setDemoSignedOut(false);
      return;
    }
    void controller.login(password, username);
  };

  return <div className={`news-h5-account is-${appearance}`}>
    <header><h1>我的</h1></header>
    <main>
      {!demoMode && controller.status === "loading" && <AccountState icon={LoaderCircle} spinning title="正在读取账号" />}
      {!demoMode && controller.status === "unavailable" && <AccountState icon={UserRound} title="账号服务未连接" />}
      {!demoMode && controller.status === "error" && <AccountState action={<button onClick={controller.retry} type="button"><RefreshCw size={13} />重试</button>} icon={Shield} title="账号信息暂不可用" />}
      {(demoMode || controller.status === "unauthenticated") && <section className="news-h5-login">
        <header><span><LogIn size={18} /></span><div><h2>{demoMode ? "演示账户已退出" : "登录 SDKWork News"}</h2><p>{demoMode ? "本机偏好与内容数据仍保留" : "使用 SDKWork IAM 账号继续"}</p></div></header>
        <form onSubmit={submitLogin}>
          {!demoMode && <>
            <label><span>账号</span><input autoComplete="username" onChange={(event) => setUsername(event.target.value)} required value={username} /></label>
            <label><span>密码</span><input autoComplete="current-password" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} /></label>
          </>}
          {controller.loginError && <p role="alert">{controller.loginError}</p>}
          <button disabled={controller.loginPending} type="submit">{controller.loginPending && <LoaderCircle className="is-spinning" size={14} />}{controller.loginPending ? "正在登录" : demoMode ? "重新进入演示账户" : "登录"}</button>
        </form>
      </section>}
    </main>
  </div>;
}

function AccountState({
  action,
  icon: Icon,
  spinning = false,
  title,
}: {
  action?: React.ReactNode;
  icon: typeof UserRound;
  spinning?: boolean;
  title: string;
}) {
  return <section className="news-h5-account__state" role="status"><Icon className={spinning ? "is-spinning" : ""} size={22} /><h2>{title}</h2>{action}</section>;
}

export type { NewsH5AccountPage, NewsH5AccountStorage };
export {
  DEFAULT_NEWS_ACCOUNT_THEME as DEFAULT_NEWS_H5_THEME,
  NEWS_ACCOUNT_ACCENT_OPTIONS as NEWS_H5_ACCENT_OPTIONS,
  NEWS_ACCOUNT_THEME_STORAGE_KEY as NEWS_H5_THEME_STORAGE_KEY,
  newsAccountAccentLabel as newsH5AccentLabel,
  newsAccountAppearanceLabel as newsH5AppearanceLabel,
  readNewsAccountTheme as readNewsH5Theme,
  resolveNewsAccountTheme as resolveNewsH5Theme,
  writeNewsAccountTheme as writeNewsH5Theme,
  type NewsAccountAccent as NewsH5Accent,
  type NewsAccountAppearance as NewsH5Appearance,
  type NewsAccountTheme as NewsH5Theme,
} from "@sdkwork/news-account-react";
export default NewsH5Account;
