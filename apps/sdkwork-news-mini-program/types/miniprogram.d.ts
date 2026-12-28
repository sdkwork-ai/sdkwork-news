interface WeixinSystemInfo {
  statusBarHeight?: number;
  theme?: "dark" | "light";
}

interface WeixinWindowInfo {
  statusBarHeight?: number;
  theme?: "dark" | "light";
  windowHeight?: number;
  windowWidth?: number;
}

interface WeixinCapsuleRect {
  bottom: number;
  height: number;
  left: number;
  right: number;
  top: number;
  width: number;
}

type WeixinThemeListener = (event: { theme: "dark" | "light" }) => void;

interface WeixinHostGlobal {
  getAppBaseInfo?(): WeixinSystemInfo;
  getMenuButtonBoundingClientRect?(): WeixinCapsuleRect;
  getStorageInfoSync?(): { keys: string[] };
  getStorageSync(key: string): unknown;
  getSystemInfoSync?(): WeixinSystemInfo;
  getWindowInfo?(): WeixinWindowInfo;
  navigateBack(options?: { success?(): void; fail?(error: unknown): void }): void;
  navigateTo(options: { url: string; success?(): void; fail?(error: unknown): void }): void;
  offThemeChange?(listener: WeixinThemeListener): void;
  onThemeChange?(listener: WeixinThemeListener): void;
  pageScrollTo?(options: {
    duration?: number;
    fail?(error: unknown): void;
    scrollTop?: number;
    selector?: string;
  }): void;
  removeStorageSync(key: string): void;
  setBackgroundColor?(options: {
    backgroundColor: string;
    backgroundColorBottom?: string;
    backgroundColorTop?: string;
    fail?(error: unknown): void;
  }): void;
  setClipboardData(options: { data: string; success?(): void; fail?(error: unknown): void }): void;
  setStorageSync(key: string, value: unknown): void;
  showToast(options: { title: string; icon?: "none" | "success" }): void;
  switchTab(options: { url: string; success?(): void; fail?(error: unknown): void }): void;
}

declare function App<T>(config: T): void;
declare function Page<T>(config: T): void;
declare function Component<T>(config: T): void;
declare function getApp<T = Record<string, unknown>>(): T;

declare const wx: WeixinHostGlobal;
