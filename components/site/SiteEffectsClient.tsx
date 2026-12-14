"use client";

import {
  initAnchors,
  initOffline,
  initProgress,
  initScrollFx,
  initSectionHighlight,
  initSmoothScroll,
  renderUnits,
  startReveals,
} from "@/lib/stb/effects";
import { watchFrames } from "@/lib/stb/motion";
import { useEffect } from "react";

export interface SiteEffectsOptions {
  /** every option below except smoothScroll/frameWatch (which default on) */
  all?: boolean;
  /** [data-mask] / [data-reveal] / [data-prow] (initReveals) */
  reveals?: boolean;
  /** .fade-in-up / .fade-in get .visible (initScrollFx) */
  scrollFx?: boolean;
  /** the reading-progress bar (initProgress) */
  progress?: boolean;
  /** copy-link buttons on h2/h3 (initAnchors) */
  anchors?: boolean;
  /** aria-current on nav #links for the section in view */
  sectionHighlight?: boolean;
  /** fill [data-lbs] / [data-degf] (initUnits) */
  units?: boolean;
  /** offline banner + service worker (initOffline) */
  offline?: boolean;
  /** gliding wheel scroll and #links (default true; off under reduced motion) */
  smoothScroll?: boolean;
  /** the lite-mode frame watcher, once per load (default true) */
  frameWatch?: boolean;
}

export default function SiteEffectsClient(o: SiteEffectsOptions) {
  const on = (k: keyof SiteEffectsOptions) => !!(o.all || o[k]);
  const reveals = on("reveals"),
    scrollFx = on("scrollFx"),
    progress = on("progress"),
    anchors = on("anchors"),
    section = on("sectionHighlight"),
    units = on("units"),
    offline = on("offline");
  const smooth = o.smoothScroll !== false,
    frames = o.frameWatch !== false;

  useEffect(() => {
    const cleanups: (() => void)[] = [];
    if (reveals) cleanups.push(startReveals());
    if (scrollFx) cleanups.push(initScrollFx());
    if (progress) cleanups.push(initProgress());
    if (anchors) cleanups.push(initAnchors());
    if (section) cleanups.push(initSectionHighlight());
    if (units) renderUnits();
    if (offline) cleanups.push(initOffline());
    if (smooth) cleanups.push(initSmoothScroll());
    if (frames) watchFrames(); // global, once per page load; not stopped on unmount
    return () => {
      cleanups.reverse().forEach((c) => c());
    };
  }, [reveals, scrollFx, progress, anchors, section, units, offline, smooth, frames]);
  return null;
}
