import { type FormEvent, useState } from "react";
import {
  LoaderCircle,
  LogIn,
  RefreshCw,
  Shield,
  UserRound,
} from "lucide-react";
import { NewsPcSettings } from "@sdkwork/news-pc-settings";
import {
  useNewsAccountController,
  useNewsAccountLocalState,
  type NewsAccountStorage,
  type NewsAccountTheme,
} from "@sdkwork/news-account-react";
import type {
  NewsAccountProfile,
  NewsAccountService,
} from "@sdkwork/news-account-service";
import type { NewsLanguageChangeContext } from "@sdkwork/news-settings";
import {
  NewsPcAccountDetail,
  type NewsPcAccountPage,
} from "./account-detail.js";
import { NewsPcAccountOverview } from "./account-overview.js";
import "./styles.css";

const DEMO_PROFILE: NewsAccountProfile = {
  displayName: "林然",
  email: "linran@sdkwork.com",
  id: "demo-user",
  username: "linran",
};

const SETTINGS_ACTION_PAGES: Readonly<Record<string, NewsPcAccountPage>> = {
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

export interface NewsPcAccountProps {
  demoMode?: boolean;
  /** Active locale tag resolved by the application bootstrap. */
  locale?: string;
  onLanguageChange?(locale: string, context: NewsLanguageChangeContext): void;
  onThemeChange?(theme: NewsAccountTheme): void;
  service?: NewsAccountService;
  storage?: NewsAccountStorage;
}

export function NewsPcAccount({
  demoMode = false,
  locale = "zh-CN",
  onLanguageChange,
  onThemeChange,
  service,
  storage,
}: NewsPcAccountProps) {
  const controller = useNewsAccountController(service);
  const local = useNewsAccountLocalState(storage, demoMode);
  const [returnToSettings, setReturnToSettings] = useState(false);
  const [demoSignedOut, setDemoSignedOut] = useState(false);
  const [page, setPage] = useState<NewsPcAccountPage>();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const profile = demoMode
    ? demoSignedOut ? undefined : DEMO_PROFILE
    : controller.profile;

  if (page === "settings" && profile) {
    return <div className="news-pc-account-detail">
      <main>
        <NewsPcSettings
          locale={locale}
          onBack={() => setPage(undefined)}
          onAction={(action) => {
            if (action === "sign-out") {
              setPage(undefined);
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
            setPage(target);
          }}
          onLanguageChange={onLanguageChange}
          onThemeChange={onThemeChange}
          storage={storage}
          version="0.1.0"
        />
      </main>
    </div>;
  }

  if (page && profile) {
    return <NewsPcAccountDetail
      controller={controller}
      demoMode={demoMode}
      local={local}
      onBack={() => {
        if (returnToSettings) {
          setReturnToSettings(false);
          setPage("settings");
          return;
        }
        setPage(undefined);
      }}
      page={page}
      profile={profile}
      service={service}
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

  return <div className={`news-pc-account is-${local.state.appearance}`}>
    <header><h1>我的</h1><p>账号、内容与偏好设置</p></header>
    <main>
      {!demoMode && controller.status === "loading" && <AccountState icon={LoaderCircle} spinning title="正在读取账号" />}
      {!demoMode && controller.status === "unavailable" && <AccountState icon={UserRound} title="账号服务未连接" description="连接 IAM 服务后即可登录和查看账号。" />}
      {!demoMode && controller.status === "error" && <AccountState icon={Shield} title="账号信息暂不可用" action={<button onClick={controller.retry} type="button"><RefreshCw size={14} />重试</button>} />}
      {((demoMode && demoSignedOut) || (!demoMode && controller.status === "unauthenticated")) && <section className="news-account-login">
        <header><span><LogIn size={19} /></span><div><h2>{demoMode ? "演示账户已退出" : "登录 SDKWork News"}</h2><p>{demoMode ? "本机偏好与内容数据仍保留" : "使用 SDKWork IAM 账号继续"}</p></div></header>
        <form onSubmit={submitLogin}>
          {!demoMode && <>
            <label><span>账号</span><input aria-label="账号" autoComplete="username" onChange={(event) => setUsername(event.target.value)} required value={username} /></label>
            <label><span>密码</span><input aria-label="密码" autoComplete="current-password" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} /></label>
          </>}
          {controller.loginError && <p role="alert">{controller.loginError}</p>}
          <button disabled={controller.loginPending} type="submit">{controller.loginPending && <LoaderCircle className="is-spinning" size={14} />}{controller.loginPending ? "正在登录" : demoMode ? "重新进入演示账户" : "登录"}</button>
        </form>
      </section>}
      {profile && <NewsPcAccountOverview
        demoMode={demoMode}
        localState={local.state}
        logoutPending={controller.logoutPending}
        onLogout={() => demoMode ? setDemoSignedOut(true) : void controller.logout()}
        onOpen={setPage}
        profile={profile}
      />}
      {controller.loginError && profile && <p className="news-account-command-error" role="alert">{controller.loginError}</p>}
    </main>
  </div>;
}

function AccountState({
  action,
  description,
  icon: Icon,
  spinning = false,
  title,
}: {
  action?: React.ReactNode;
  description?: string;
  icon: typeof UserRound;
  spinning?: boolean;
  title: string;
}) {
  return <section className="news-account-state" role="status"><Icon className={spinning ? "is-spinning" : ""} size={23} /><h2>{title}</h2>{description && <p>{description}</p>}{action}</section>;
}

export type { NewsAccountStorage as NewsPcAccountStorage } from "@sdkwork/news-account-react";
export {
  DEFAULT_NEWS_ACCOUNT_THEME as DEFAULT_NEWS_PC_THEME,
  NEWS_ACCOUNT_ACCENT_OPTIONS as NEWS_PC_ACCENT_OPTIONS,
  NEWS_ACCOUNT_THEME_STORAGE_KEY as NEWS_PC_THEME_STORAGE_KEY,
  newsAccountAccentLabel as newsPcAccentLabel,
  newsAccountAppearanceLabel as newsPcAppearanceLabel,
  readNewsAccountTheme as readNewsPcTheme,
  resolveNewsAccountTheme as resolveNewsPcTheme,
  writeNewsAccountTheme as writeNewsPcTheme,
  type NewsAccountAccent as NewsPcAccent,
  type NewsAccountAppearance as NewsPcAppearance,
  type NewsAccountTheme as NewsPcTheme,
} from "@sdkwork/news-account-react";
export default NewsPcAccount;
