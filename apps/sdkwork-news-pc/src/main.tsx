import React from "react";
import ReactDOM from "react-dom/client";
import {
  resolveNewsPcShellMessages,
  type NewsPcBootstrapMessages,
} from "@sdkwork/news-pc-workspace-shell";
import App from "./App";
import "./index.css";
import "./theme.css";
import { resolvePcInitialLocale } from "./bootstrap/locale";
import {
  applyPcFontSize,
  applyPcTheme,
  readInitialPcFontSize,
  readInitialPcTheme,
} from "./theme";

const initialLocale = resolvePcInitialLocale();
const startupMessages = resolveNewsPcShellMessages(initialLocale).boot;

applyPcTheme(readInitialPcTheme(window.localStorage));
applyPcFontSize(readInitialPcFontSize(window.localStorage));
document.title = startupMessages.title;

const root = ReactDOM.createRoot(document.getElementById("root")!);

root.render(
  <React.StrictMode>
    <StartupScreen messages={startupMessages} />
  </React.StrictMode>,
);

async function bootstrap(): Promise<void> {
  try {
    // Feature runtime stays outside the entry chunk; the shell paints first.
    const { createNewsBrowserRuntime } = await import("@sdkwork/news-runtime");
    const runtime = await createNewsBrowserRuntime({
      environment: import.meta.env,
      platform: "WEB",
      storage: window.localStorage,
    });
    root.render(
      <React.StrictMode>
        <App
          accountDemoMode={runtime.account.mode === "demo"}
          accountService={runtime.account.service}
          accountStorage={window.localStorage}
          agentService={runtime.agent.service}
          aiStoreDemoMode={runtime.aiStore.mode === "demo"}
          aiStoreService={runtime.aiStore.service}
          assistantDemoMode={runtime.agent.mode === "demo"}
          commentsService={runtime.comments.service}
          initialLocale={initialLocale}
          newsDemoMode={runtime.news.mode === "demo"}
          newsService={runtime.news.service}
        />
      </React.StrictMode>,
    );
  } catch (error) {
    console.error("SDKWork News PC bootstrap failed.", error);
    root.render(
      <main className="runtime-failure" role="alert">
        <h1>{startupMessages.failureTitle}</h1>
        <p>{startupMessages.failureBody}</p>
      </main>,
    );
  }
}

function StartupScreen({ messages }: { messages: NewsPcBootstrapMessages }) {
  return (
    <main className="news-startup" aria-live="polite">
      <div className="news-startup__mark">{messages.startupMark}</div>
      <strong>{messages.startupTitle}</strong>
      <span>{messages.startupSubtitle}</span>
      <i aria-hidden="true" />
    </main>
  );
}

void bootstrap();
