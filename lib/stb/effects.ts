import { EXP, PRO, REVEAL_ON_SCROLL, isReduced, motionFactor } from "./motion";

type Cleanup = () => void;
const noop: Cleanup = () => {};
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(sel)) as T[];

/* ---------------- reveals ---------------- */
export interface Reveals {
  /** register a custom reveal: fire() runs now (reveals are off) or on entry */
  shot(el: HTMLElement | null, fire: () => void): void;
  /** check pending reveals against the viewport (SiteEffects drives it) */
  tick(): void;
}
/** [data-mask] (with [data-line] children), [data-reveal], [data-prow]
    (with [data-pnum]/[data-ptitle]/[data-pbody]). With REVEAL_ON_SCROLL off
    (it is), each fires at once: its resting state is the finished state. */
export function initReveals(root: ParentNode = document): Reveals {
  const shots: { el: HTMLElement; fire: () => void; done: boolean }[] = [];
  const armed = REVEAL_ON_SCROLL && !isReduced();
  const f = motionFactor();
  function shot(el: HTMLElement | null, fire: () => void) {
    if (!el || el.dataset.fxd) return;
    el.dataset.fxd = "1";
    if (!armed) {
      fire();
      return;
    }
    shots.push({ el, fire, done: false });
  }
  $$("[data-mask]", root).forEach((mk) => {
    const lines = $$("[data-line]", mk);
    if (armed)
      lines.forEach((l) => {
        l.style.transform = "translateY(110%)";
      });
    shot(mk, () => {
      lines.forEach((l, i) => {
        l.style.transition = "transform 700ms " + EXP + " " + i * 80 + "ms";
        l.style.transform = "translateY(0)";
      });
    });
  });
  $$("[data-reveal]", root).forEach((el) => {
    if (armed) {
      el.style.opacity = "0";
      el.style.transform = "translateY(" + 20 * f + "px)";
    }
    shot(el, () => {
      el.style.transition = "opacity 600ms " + EXP + ", transform 600ms " + EXP;
      el.style.opacity = "1";
      el.style.transform = "translateY(0)";
    });
  });
  $$("[data-prow]", root).forEach((row) => {
    const num = row.querySelector<HTMLElement>("[data-pnum]"),
      ttl = row.querySelector<HTMLElement>("[data-ptitle]"),
      bdy = row.querySelector<HTMLElement>("[data-pbody]");
    if (!num || !ttl || !bdy) return;
    if (armed) {
      num.style.opacity = "0";
      ttl.style.opacity = "0";
      ttl.style.transform = "translateX(" + -16 * f + "px)";
      bdy.style.opacity = "0";
    }
    shot(row, () => {
      num.style.transition = "opacity 300ms " + PRO;
      num.style.opacity = "1";
      ttl.style.transition = "opacity 500ms " + PRO + " 80ms, transform 500ms " + PRO + " 80ms";
      ttl.style.opacity = "1";
      ttl.style.transform = "translateX(0)";
      bdy.style.transition = "opacity 500ms " + PRO + " 140ms";
      bdy.style.opacity = "1";
    });
  });
  function tick() {
    const vh = innerHeight;
    for (const s of shots) {
      if (s.done) continue;
      const r = s.el.getBoundingClientRect();
      if (r.top < vh * 0.85 && r.bottom > 0) {
        s.done = true;
        s.fire();
      }
    }
  }
  return { shot, tick };
}

/** Runs initReveals and a rAF loop ticking it (only when reveals are armed).
    Returns cleanup. */
export function startReveals(root: ParentNode = document): Cleanup {
  const fx = initReveals(root);
  if (!REVEAL_ON_SCROLL || isReduced()) return noop;
  let raf = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    fx.tick();
  };
  raf = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(raf);
}

/* ---------------- .fade-in-up / .fade-in ---------------- */
export function initScrollFx(root: ParentNode = document): Cleanup {
  const els = $$(".fade-in-up, .fade-in", root);
  if (!els.length) return noop;
  if (!REVEAL_ON_SCROLL || isReduced() || !("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("visible"));
    return noop;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add("visible");
        io.unobserve(en.target);
      });
    },
    { rootMargin: "0px 0px -12% 0px", threshold: 0.15 },
  );
  els.forEach((el) => io.observe(el));
  return () => io.disconnect();
}

/* ---------------- reading progress bar ---------------- */
export function initProgress(): Cleanup {
  const bar = document.createElement("div");
  bar.id = "progressBar";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  let dirty = true,
    raf = 0;
  const mark = () => {
    dirty = true;
  };
  addEventListener("scroll", mark, { passive: true });
  addEventListener("resize", mark, { passive: true });
  const frame = () => {
    raf = requestAnimationFrame(frame);
    if (!dirty) return;
    dirty = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? scrollY / max : 0;
    bar.style.transform = "scaleX(" + (p < 0 ? 0 : p > 1 ? 1 : p).toFixed(4) + ")";
  };
  frame();
  return () => {
    cancelAnimationFrame(raf);
    removeEventListener("scroll", mark);
    removeEventListener("resize", mark);
    bar.remove();
  };
}

/* ---------------- current section in the nav ---------------- */
export function initSectionHighlight(): Cleanup {
  const links = $$<HTMLAnchorElement>('nav.bar .links a[href*="#"]');
  if (!links.length || !("IntersectionObserver" in window)) return noop;
  const byId: Record<string, HTMLAnchorElement> = {};
  links.forEach((a) => {
    const id = (a.getAttribute("href") || "").split("#")[1];
    if (id && document.getElementById(id)) byId[id] = a;
  });
  if (byId.how && !byId.sensors && document.getElementById("sensors")) byId.sensors = byId.how;
  const visible: Record<string, number> = {};
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        visible[en.target.id] = en.isIntersecting ? en.intersectionRatio : 0;
      });
      let best: string | null = null,
        bestV = 0;
      Object.keys(visible).forEach((id) => {
        if (visible[id] > bestV) {
          bestV = visible[id];
          best = id;
        }
      });
      links.forEach((a) => a.removeAttribute("aria-current"));
      if (best && byId[best]) byId[best].setAttribute("aria-current", "true");
    },
    { threshold: [0, 0.15, 0.4, 0.75], rootMargin: "-48px 0px -40% 0px" },
  );
  Object.keys(byId).forEach((id) => {
    const el = document.getElementById(id);
    if (el) io.observe(el);
  });
  return () => {
    io.disconnect();
    links.forEach((a) => a.removeAttribute("aria-current"));
  };
}

/* ---------------- copy-link buttons on every h2/h3 ---------------- */
const LINK_ICON =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/></svg>';
/** Gives every h2/h3 (outside #palette, .packet-doc, [data-no-anchor]) a
    stable id and a copy-link button. Give a heading an explicit id in JSX if
    you link to it. */
export function initAnchors(root: ParentNode = document): Cleanup {
  const used: Record<string, number> = {};
  const added: HTMLButtonElement[] = [],
    idsSet: HTMLElement[] = [],
    timers: ReturnType<typeof setTimeout>[] = [];
  $$("h2, h3", root).forEach((h) => {
    if (h.closest("#palette, .packet-doc, [data-no-anchor]")) return;
    if (h.querySelector(":scope > .anchor-link")) return;
    let id = h.id;
    if (!id) {
      id = (h.textContent || "")
        .trim()
        .toLowerCase()
        .replace(/[’']/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 48);
      if (!id) return;
      while (used[id] || document.getElementById(id))
        id = id.replace(/-\d+$/, "") + "-" + ((used[id] || 1) + 1);
      h.id = id;
      idsSet.push(h);
    }
    used[id] = 1;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "anchor-link";
    const name = (h.textContent || "section").trim().replace(/\s+/g, " ").slice(0, 60);
    b.setAttribute("aria-label", "Copy link to “" + name + "”");
    b.innerHTML = LINK_ICON;
    b.addEventListener("click", () => {
      const url = location.origin + location.pathname + "#" + h.id;
      const done = () => {
        b.setAttribute("data-copied", "1");
        b.setAttribute("aria-label", "Link copied");
        timers.push(
          setTimeout(() => {
            b.removeAttribute("data-copied");
            b.setAttribute("aria-label", "Copy link to “" + name + "”");
          }, 1600),
        );
      };
      if (navigator.clipboard && navigator.clipboard.writeText)
        navigator.clipboard.writeText(url).then(done, done);
      else {
        location.hash = h.id;
        done();
      }
    });
    h.appendChild(b);
    added.push(b);
  });
  return () => {
    timers.forEach(clearTimeout);
    added.forEach((b) => b.remove());
    idsSet.forEach((h) => h.removeAttribute("id"));
  };
}

/* ---------------- units: lbs/kg, °F/°C ---------------- */
export const UNIT_KEY = "stb-units";
export type UnitMode = "imperial" | "metric";
let unitToggleOn = false;
/** Only a page showing <UnitToggle> honours a saved metric choice. */
export function setUnitToggleOn(on: boolean) {
  unitToggleOn = on;
}
export function unitMode(): UnitMode {
  if (!unitToggleOn) return "imperial";
  try {
    return localStorage.getItem(UNIT_KEY) === "metric" ? "metric" : "imperial";
  } catch {
    return "imperial";
  }
}
/** Rewrites the text of every [data-lbs] / [data-degf] element under root
    from its raw value. Call it again after adding such elements. */
export function renderUnits(root: ParentNode = document): void {
  const metric = unitMode() === "metric";
  $$("[data-lbs]", root).forEach((el) => {
    const raw = parseFloat(el.getAttribute("data-lbs") || "");
    if (isNaN(raw)) return;
    el.textContent = metric
      ? (raw * 0.45359237).toFixed(1) + " kg"
      : raw.toLocaleString("en-US") + " lbs";
  });
  $$("[data-degf]", root).forEach((el) => {
    const raw = parseFloat(el.getAttribute("data-degf") || "");
    if (isNaN(raw)) return;
    el.textContent = metric ? (((raw - 32) * 5) / 9).toFixed(1) + "°C" : raw + "°F";
  });
}
/** Pure formatters, for text you render in JSX yourself. */
export function formatLbs(lbs: number, mode: UnitMode = "imperial"): string {
  return mode === "metric"
    ? (lbs * 0.45359237).toFixed(1) + " kg"
    : lbs.toLocaleString("en-US") + " lbs";
}
export function formatDegF(f: number, mode: UnitMode = "imperial"): string {
  return mode === "metric" ? (((f - 32) * 5) / 9).toFixed(1) + "°C" : f + "°F";
}

/* ---------------- offline banner + service worker ---------------- */
export function initOffline(): Cleanup {
  const banner = document.createElement("div");
  banner.id = "offlineBanner";
  banner.setAttribute("role", "status");
  banner.setAttribute("aria-live", "polite");
  banner.textContent = "Offline — showing cached version";
  document.body.appendChild(banner);
  const sync = () => banner.classList.toggle("on", navigator.onLine === false);
  addEventListener("online", sync);
  addEventListener("offline", sync);
  sync();
  registerServiceWorker();
  return () => {
    removeEventListener("online", sync);
    removeEventListener("offline", sync);
    banner.remove();
  };
}
let swRegistered = false;
/** Registers /sw.js (https or localhost only; never in `next dev`, where a
    caching worker would serve stale bundles). Once per page load. */
export function registerServiceWorker(): void {
  if (swRegistered || !("serviceWorker" in navigator)) return;
  if (process.env.NODE_ENV !== "production") return;
  if (
    location.protocol !== "https:" &&
    location.hostname !== "localhost" &&
    location.hostname !== "127.0.0.1"
  )
    return;
  swRegistered = true;
  navigator.serviceWorker
    .register("/sw.js", { scope: "/", updateViaCache: "none" })
    .catch(() => {});
}

/* ---------------- smooth scroll ----------------
   Wheel/trackpad input glides; same-page #links glide too. Off under reduced
   motion / lite. One instance at a time (SiteEffects starts it). */
export interface SmoothScroll {
  glideTo(el: Element): void;
  stop(): void;
}
let smooth: (SmoothScroll & { destroy(): void; refs: number }) | null = null;
export function getSmoothScroll(): SmoothScroll | null {
  return smooth;
}

export function initSmoothScroll(opts: { ease?: number } = {}): Cleanup {
  if (isReduced()) return noop;
  if (smooth) {
    smooth.refs++;
    return releaseSmooth;
  }
  const EASE = opts.ease || 0.11;
  const root = document.documentElement;
  let target = scrollY,
    current = scrollY,
    raf = 0,
    last = 0,
    ours = false;
  const prevBehavior = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";

  const maxY = () => root.scrollHeight - innerHeight;
  const clamp = (v: number) => Math.max(0, Math.min(maxY(), v));
  function frame(now: number) {
    const dt = last ? Math.min(64, now - last) : 16.7;
    last = now;
    current += (target - current) * (1 - Math.pow(1 - EASE, dt / 16.7));
    if (Math.abs(target - current) < 0.5) current = target;
    ours = true;
    scrollTo(0, current);
    if (current !== target) raf = requestAnimationFrame(frame);
    else {
      raf = 0;
      last = 0;
    }
  }
  const run = () => {
    if (!raf) {
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  };
  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    target = current = scrollY;
  };

  function scrollsItself(el: Element | null): boolean {
    for (; el && el.nodeType === 1 && el !== document.body; el = el.parentElement) {
      if (el.matches(".leaflet-container.is-engaged, dialog, #palette, select, textarea"))
        return true;
      const oy = getComputedStyle(el).overflowY;
      if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 1) return true;
    }
    return false;
  }
  const onWheel = (e: WheelEvent) => {
    if (
      isReduced() ||
      e.defaultPrevented ||
      e.ctrlKey ||
      Math.abs(e.deltaX) > Math.abs(e.deltaY) ||
      scrollsItself(e.target as Element)
    )
      return;
    e.preventDefault();
    if (!raf) target = current = scrollY;
    const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1;
    target = clamp(target + e.deltaY * unit);
    run();
  };
  const onScroll = () => {
    if (ours) {
      ours = false;
      return;
    }
    if (!raf) target = current = scrollY;
  };
  const onKey = (e: KeyboardEvent) => {
    if (/^(Arrow|Page|Home|End| )/.test(e.key) || e.key === " ") stop();
  };

  function glideTo(el: Element) {
    const nav = document.getElementById("nav");
    const offset = (nav ? nav.getBoundingClientRect().bottom : 0) + 16;
    if (!raf) current = scrollY;
    target = clamp(el.getBoundingClientRect().top + scrollY - offset);
    run();
    const h = el as HTMLElement;
    if (!h.hasAttribute("tabindex") && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(h.tagName))
      h.setAttribute("tabindex", "-1");
    h.focus({ preventScroll: true });
  }
  /* Capture phase, so a same-page #link glides before next/link handles it. */
  const onClick = (e: MouseEvent) => {
    const a = (e.target as Element | null)?.closest?.("a[href*='#']") as HTMLAnchorElement | null;
    if (
      isReduced() ||
      !a ||
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      a.target
    )
      return;
    const url = new URL(a.href, location.href);
    const norm = (p: string) => p.replace(/(index)?(\.html)?$/, "").replace(/\/$/, "") || "/";
    if (
      url.origin !== location.origin ||
      norm(url.pathname) !== norm(location.pathname) ||
      url.hash.length < 2
    )
      return;
    const el = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();
    history.pushState(history.state, "", location.pathname + location.search + url.hash);
    glideTo(el);
  };
  const onLite = () => {
    stop();
    destroy();
  };

  addEventListener("wheel", onWheel, { passive: false });
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("keydown", onKey);
  addEventListener("touchstart", stop, { passive: true });
  document.addEventListener("click", onClick, true);
  addEventListener("stb-lite", onLite);

  function destroy() {
    if (raf) cancelAnimationFrame(raf);
    removeEventListener("wheel", onWheel);
    removeEventListener("scroll", onScroll);
    removeEventListener("keydown", onKey);
    removeEventListener("touchstart", stop);
    document.removeEventListener("click", onClick, true);
    removeEventListener("stb-lite", onLite);
    root.style.scrollBehavior = prevBehavior;
    smooth = null;
  }
  smooth = { glideTo, stop, destroy, refs: 1 };
  return releaseSmooth;
}
function releaseSmooth() {
  if (smooth && --smooth.refs <= 0) smooth.destroy();
}
