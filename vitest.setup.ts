import "@testing-library/jest-dom/vitest";
import { configure } from "@testing-library/dom";

// Lazy route chunks transform/import asynchronously under the shared vitest
// worker pool; keep async query waits aligned with the 15s test timeout.
configure({ asyncUtilTimeout: 5000 });

// jsdom does not implement matchMedia; app shells read it for the system theme.
if (typeof window !== "undefined" && typeof window.matchMedia !== "function") {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string): MediaQueryList => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    } as MediaQueryList),
  });
}

