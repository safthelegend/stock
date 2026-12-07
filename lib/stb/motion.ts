/* ============================================================================
   Motion: lite mode, reduced motion, viewport factors, easing.
   Port of the top of assets/site.js (LITE MODE ... EXP/PRO) and of its frame
   watcher. SSR-safe: nothing touches window at module load. On the server
   every getter answers the "no motion, desktop" defaults.

   LITE MODE. On a slow or low-memory device the site runs the way it does
   for someone who has asked for reduced motion: no gliding scroll, no
   scroll-driven box, no looping scenes, everything simply in place. It turns
   on when the device has <= 2 GB memory (or <= 4 GB with <= 4 cores), asks to
   save data, or the frame watcher sees < ~30 fps (remembered for a week).
   ?lite=1 / ?lite=0 on any URL forces it on/off, and is remembered.
   ============================================================================ */
export const LITE_KEY = "stb-lite";
export const LITE_DAYS = 7;

/** Easing used by reveals: expressive and productive. */
export const EXP = "cubic-bezier(0.4, 0.14, 0.3, 1)";
export const PRO = "cubic-bezier(0.2, 0, 0.38, 0.9)";

const isBrowser = () => typeof window !== "undefined";

interface NavigatorExtras { deviceMemory?: number; connection?: { saveData?: boolean } }

let liteCache: boolean | null = null;
function detectLite(): boolean {
  let saved: string | null = null;
  try {
    const q = /[?&]lite=([01])(?:&|$)/.exec(location.search);
    if (q) localStorage.setItem(LITE_KEY, q[1] === "1" ? "on" : "off");
    saved = localStorage.getItem(LITE_KEY);
  } catch { /* storage blocked */ }
  if (saved === "off") return false;
  if (saved === "on") return true;
  if (saved && /^auto:\d+$/.test(saved) && Date.now() - Number(saved.slice(5)) < LITE_DAYS * 864e5) return true;
  const n = navigator as Navigator & NavigatorExtras;
  const mem = n.deviceMemory, cores = n.hardwareConcurrency, conn = n.connection;
  return !!((conn && conn.saveData) || (mem && mem <= 2) || (mem && mem <= 4 && cores && cores <= 4));
}

/** Lite mode is on (slow device, saved data, or ?lite=1). false on the server. */
export function isLite(): boolean {
  if (!isBrowser()) return false;
  if (liteCache === null) liteCache = detectLite();
  return liteCache;
}

/** prefers-reduced-motion, or lite mode. Read it when you need it (it can
    turn true later if the frame watcher switches lite on). false on the server. */
export function isReduced(): boolean {
  if (!isBrowser()) return false;
  return isLite() || matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Phone-sized viewport at the time of the call (innerWidth < 768). */
export function isMobile(): boolean {
  return isBrowser() && innerWidth < 768;
}

/** Distance factor for motion: 0.5 on phones, 1 elsewhere (site.js `f`). */
export function motionFactor(): number {
  return isMobile() ? 0.5 : 1;
}

/* ---------- lite stylesheet switch ---------- */
const RM = /\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/gi;
function walkRules(rules: CSSRuleList) {
  for (let i = 0; i < rules.length; i++) {
    const r = rules[i] as CSSRule & { media?: MediaList; cssRules?: CSSRuleList };
    if (r instanceof CSSMediaRule && /prefers-reduced-motion\s*:\s*reduce/i.test(r.media.mediaText)) {
      r.media.mediaText = r.media.mediaText.replace(RM, "(min-width: 0px)");
    }
    if (r.cssRules) walkRules(r.cssRules);
  }
}

/** Marks <html class="lite"> and switches on every prefers-reduced-motion
    rule in every stylesheet currently in the document. Idempotent: call it
    again after new <style>s arrive (PageSetup does, on each page). */
export function startLite(): void {
  if (!isBrowser()) return;
  document.documentElement.classList.add("lite");
  Array.prototype.forEach.call(document.styleSheets, (sh: CSSStyleSheet) => {
    try { walkRules(sh.cssRules); } catch { /* another origin's sheet (fonts) */ }
  });
}

/* ---------- motion store (for React) ---------- */
type Listener = () => void;
const listeners = new Set<Listener>();
function emit() { listeners.forEach((l) => l()); }
/** Subscribe to lite-mode changes (used by useMotion). */
export function onMotionChange(l: Listener): () => void { listeners.add(l); return () => { listeners.delete(l); }; }

/** Turns lite mode on now (the frame watcher calls this). Persists for a week. */
export function goLite(): void {
  liteCache = true;
  if (isBrowser()) {
    document.documentElement.classList.add("lite");
    try { localStorage.setItem(LITE_KEY, "auto:" + Date.now()); } catch { /* */ }
    window.dispatchEvent(new Event("stb-lite"));
  }
  emit();
}

/* ---------- scrub helpers (site.js) ---------- */
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** Remaps the slice [a, b] of a 0..1 progress value onto its own 0..1. */
export const sub = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Scroll budgets of the home page's scroll-scrubbed boxes (site.js). */
export const SCRUB_LENGTH_VH = 150;
export const MID_SCRUB_LENGTH_VH = 120;

/** Reveal-on-scroll is off site-wide (site.js REVEAL_ON_SCROLL). */
export const REVEAL_ON_SCROLL = false;

/** Reads a CSS custom property from <html> (or from `el`). "" on the server. */
export function getVar(name: string, el?: Element): string {
  if (!isBrowser()) return "";
  return getComputedStyle(el || document.documentElement).getPropertyValue(name).trim();
}

/* ======================================================================
   FRAME WATCHER: times frames during the opening seconds and the first
   few scrolls; two slow stretches (median frame > 30 ms) switch lite on.
   Runs once per full page load. Returns a stop function.
   ====================================================================== */
let watcherStarted = false;
export function watchFrames(onLite?: () => void): () => void {
  if (!isBrowser() || watcherStarted || isReduced()) return () => {};
  try { if (localStorage.getItem(LITE_KEY) === "off") return () => {}; } catch { /* */ }
  watcherStarted = true;
  let slow = 0, smooth = 0, gaps: number[] = [], last = 0, until = 0, running = false, dead = false;
  function settle() {
    running = false; last = 0;
    if (gaps.length >= 20) {
      const g = gaps.sort((a, b) => a - b);
      if (g[g.length >> 1] > 30) slow++; else smooth++;
    }
    gaps = [];
    if (slow >= 2) { stop(); goLite(); onLite?.(); }
    else if (smooth >= 8) removeEventListener("scroll", onScroll);
  }
  function tick(t: number) {
    if (dead) return;
    if (document.visibilityState !== "visible") { gaps = []; running = false; last = 0; return; }
    if (last && t - last < 250) gaps.push(t - last);
    last = t;
    if (t < until && gaps.length < 60) requestAnimationFrame(tick); else settle();
  }
  function watch(ms: number) {
    until = performance.now() + ms;
    if (!running) { running = true; requestAnimationFrame(tick); }
  }
  function onScroll() { watch(1200); }
  function stop() { dead = true; removeEventListener("scroll", onScroll); }
  watch(2500);
  addEventListener("scroll", onScroll, { passive: true });
  return stop;
}
