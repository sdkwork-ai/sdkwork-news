import React from "react";
import ReactDOM from "react-dom/client";
import {
  resolveNewsH5ShellMessages,
  type NewsH5BootstrapMessages,
} from "@sdkwork/news-h5-shell";
import App from "./App";
import "./styles.css";
import "./theme.css";
import { resolveH5InitialLocale } from "./bootstrap/locale";
import {
  applyH5FontSize,
  applyH5Theme,
  readInitialH5FontSize,
  readInitialH5Theme,
} from "./theme";

const initialLocale = resolveH5InitialLocale();
const startupMessages = resolveNewsH5ShellMessages(initialLocale).boot;

applyH5Theme(readInitialH5Theme(window.localStorage));
applyH5FontSize(readInitialH5FontSize(window.localStorage));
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
      platform: "H5",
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
    console.error("SDKWork News H5 bootstrap failed.", error);
    root.render(
      <main className="runtime-failure" role="alert">
        <h1>{startupMessages.failureTitle}</h1>
        <p>{startupMessages.failureBody}</p>
      </main>,
    );
  }
}

function StartupScreen({ messages }: { messages: NewsH5BootstrapMessages }) {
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
