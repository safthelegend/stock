"use client";

import { useSyncExternalStore } from "react";
import { isLite, isMobile, isReduced, onMotionChange } from "./motion";

export interface MotionState {
  /** reduced motion or lite */
  reduced: boolean;
  lite: boolean;
  /** innerWidth < 768 when first read */
  mob: boolean;
  /** 0.5 on phones, 1 otherwise */
  f: number;
}
const SERVER_MOTION: MotionState = { reduced: false, lite: false, mob: false, f: 1 };
let snap: MotionState | null = null;
function snapshot(): MotionState {
  const reduced = isReduced(),
    lite = isLite(),
    mob = isMobile();
  if (!snap || snap.reduced !== reduced || snap.lite !== lite || snap.mob !== mob) {
    snap = { reduced, lite, mob, f: mob ? 0.5 : 1 };
  }
  return snap;
}
function subscribe(l: () => void) {
  const off = onMotionChange(l);
  const mq = matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", l);
  addEventListener("resize", l, { passive: true });
  return () => {
    off();
    mq.removeEventListener("change", l);
    removeEventListener("resize", l);
  };
}

/** { reduced, lite, mob, f } for render. Server and first client render use
    the no-motion-preference defaults, then update after hydration. Inside
    effects and event handlers prefer isReduced() directly. */
export function useMotion(): MotionState {
  return useSyncExternalStore(subscribe, snapshot, () => SERVER_MOTION);
}
