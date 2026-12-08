"use client";

import {
  THEME_LABEL,
  currentTheme,
  nextTheme,
  onThemeChange,
  setTheme,
  type Theme,
} from "@/lib/stb/theme";
import { useTheme } from "@/lib/stb/useTheme";
import { useEffect, useRef } from "react";

export const THEME_ANNOUNCE = "stb-theme-announce";

export default function ThemeToggle({ onChange }: { onChange?: (t: Theme) => void }) {
  const theme = useTheme(); // null until hydrated: render like the static HTML
  const cb = useRef(onChange);
  useEffect(() => {
    cb.current = onChange;
  });
  useEffect(() => onThemeChange((t) => cb.current?.(t)), []);

  const cur = theme;
  const next = cur ? nextTheme(cur) : null;
  return (
    <button
      id="themeToggle"
      type="button"
      aria-label={
        cur && next
          ? "Colour theme: " + THEME_LABEL[cur] + ". Switch to " + THEME_LABEL[next] + "."
          : "Colour theme"
      }
      title={cur ? "Theme: " + THEME_LABEL[cur] : undefined}
      onClick={() => {
        const n = nextTheme(currentTheme());
        setTheme(n);
        window.dispatchEvent(
          new CustomEvent(THEME_ANNOUNCE, { detail: THEME_LABEL[n] + " theme" }),
        );
      }}
    >
      <svg
        data-theme-icon="light"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={{ display: cur === "light" ? "block" : "none" }}
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      </svg>
      <svg
        data-theme-icon="dark"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={{ display: cur === "dark" ? "block" : "none" }}
      >
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      </svg>
      <svg
        data-theme-icon="stock"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={{ display: cur === "stock" ? "block" : "none" }}
      >
        <rect x="3" y="5" width="18" height="15" rx="2" />
        <path d="M3 10h18" />
        <path d="M8 16l2-2 2 2" />
        <path d="M14 16l2-2 2 2" />
      </svg>
      <span className="theme-name">{cur ? THEME_LABEL[cur] : "Light"}</span>
    </button>
  );
}

/** The polite live region (p#themeStatus.vh) that announces a switch. */
export function ThemeStatus() {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const on = (e: Event) => {
      if (ref.current) ref.current.textContent = String((e as CustomEvent).detail || "");
    };
    window.addEventListener(THEME_ANNOUNCE, on);
    return () => window.removeEventListener(THEME_ANNOUNCE, on);
  }, []);
  return <p ref={ref} id="themeStatus" className="vh" role="status" aria-live="polite" />;
}
