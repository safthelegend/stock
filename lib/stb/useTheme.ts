"use client";

import { useSyncExternalStore } from "react";
import { currentTheme, onThemeChange, type Theme } from "./theme";

/** The theme in force, as React state. null during SSR and hydration (the
    server cannot know it), then the real value. */
export function useTheme(): Theme | null {
  return useSyncExternalStore(
    (cb) => onThemeChange(() => cb()),
    currentTheme,
    () => null,
  );
}
