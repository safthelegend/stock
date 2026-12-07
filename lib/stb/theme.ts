/* ============================================================================
   Theme: light -> dark -> stock (site.js initTheme).
   "light" and "dark" mirror the system; "stock" is the opt-in brand mode.
   The choice persists in localStorage "stb-theme" and is applied before first
   paint by the inline script in app/layout.tsx (THEME_BOOT_SCRIPT).
   ============================================================================ */
export const THEMES = ["light", "dark", "stock"] as const;
export type Theme = (typeof THEMES)[number];
export const THEME_LABEL: Record<Theme, string> = { light: "Light", dark: "Dark", stock: "Stock" };
export const THEME_KEY = "stb-theme";

/** Runs in <head> before first paint (identical to the old pages' script),
    plus the no-reveal mark site.js set (REVEAL_ON_SCROLL is off). */
export const THEME_BOOT_SCRIPT =
  'try { var t = localStorage.getItem("stb-theme"); if (t === "light" || t === "dark" || t === "stock") document.documentElement.setAttribute("data-theme", t); } catch (e) {}' +
  'document.documentElement.classList.add("no-reveal");';

const isTheme = (t: unknown): t is Theme => THEMES.indexOf(t as Theme) > -1;

/** The saved choice, or null (following the system). */
export function storedTheme(): Theme | null {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return isTheme(t) ? t : null;
  } catch { return null; }
}

/** The mode in force: an explicit choice, else the system's. "light" on the server. */
export function currentTheme(): Theme {
  if (typeof document === "undefined") return "light";
  const t = document.documentElement.getAttribute("data-theme");
  if (isTheme(t)) return t;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function nextTheme(t: Theme = currentTheme()): Theme {
  return THEMES[(THEMES.indexOf(t) + 1) % THEMES.length];
}

type Listener = (t: Theme) => void;
const listeners = new Set<Listener>();
let sysBound = false;
function bindSystem() {
  if (sysBound || typeof window === "undefined") return;
  sysBound = true;
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    // Only follow the system when the reader has not chosen for themselves.
    if (document.documentElement.getAttribute("data-theme")) return;
    const t = currentTheme();
    listeners.forEach((l) => l(t));
  });
}

/** Applies and saves a theme (with the theme cross-fade), and notifies. */
export function setTheme(t: Theme): void {
  const html = document.documentElement;
  html.setAttribute("data-theme-anim", "");
  html.setAttribute("data-theme", t);
  try { localStorage.setItem(THEME_KEY, t); } catch { /* */ }
  listeners.forEach((l) => l(t));
}

/** Calls fn whenever the theme in force changes (toggle, or the system while
    following it). Returns an unsubscribe. The home page uses this to repaint
    canvases that read colours with getVar(). */
export function onThemeChange(fn: Listener): () => void {
  bindSystem();
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
