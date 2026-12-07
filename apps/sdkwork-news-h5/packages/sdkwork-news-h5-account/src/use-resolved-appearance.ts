import { useEffect, useState } from "react";

export type NewsH5ResolvedAppearance = "dark" | "light";

const DARK_QUERY = "(prefers-color-scheme: dark)";

/**
 * Reads the appearance the H5 shell actually painted. The shell resolves
 * `system` (including preview URL overrides) once and publishes the result as
 * `data-news-theme` on the document root, so account surfaces follow that
 * single source of truth instead of re-resolving the preference themselves.
 */
export function useResolvedAppearance(): NewsH5ResolvedAppearance {
  const [appearance, setAppearance] = useState(readResolvedAppearance);
  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => {
      setAppearance(readResolvedAppearance());
    });
    observer.observe(root, { attributeFilter: ["data-news-theme"], attributes: true });
    setAppearance(readResolvedAppearance());
    return () => observer.disconnect();
  }, []);
  return appearance;
}

function readResolvedAppearance(): NewsH5ResolvedAppearance {
  const applied = typeof document === "undefined"
    ? undefined
    : document.documentElement.dataset.newsTheme;
  if (applied === "dark" || applied === "light") {
    return applied;
  }
  return prefersDark() ? "dark" : "light";
}

function prefersDark(): boolean {
  return typeof window !== "undefined"
    && typeof window.matchMedia === "function"
    && window.matchMedia(DARK_QUERY).matches;
}
