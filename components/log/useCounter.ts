"use client";

import { isReduced } from "@/lib/stb/motion";
import { useEffect, useRef, useState } from "react";

/* Numbers that count up (the old log.html counter()). Like the home page:
   from zero the first time the log loads, then from wherever they are when
   the log changes. Returns the text to show: `empty` until the first value. */

function fmt(v: number, dp: number, unit: string) {
  return v.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp }) + unit;
}

export function useCounter(
  value: number | null,
  opts: { unit?: string; empty?: string; onDone?: () => void } = {},
): string {
  const { unit = "", empty = "–" } = opts;
  const [text, setText] = useState(empty);
  const st = useRef({ shown: 0, goal: null as number | null, raf: 0 });
  const done = useRef(opts.onDone);
  useEffect(() => {
    done.current = opts.onDone;
  });

  useEffect(() => {
    const s = st.current;
    if (value === null || value === s.goal) return;
    const from = s.goal === null ? 0 : s.shown,
      dp = value % 1 ? 1 : 0,
      v = value;
    s.goal = v;
    cancelAnimationFrame(s.raf);
    if (isReduced()) {
      s.shown = v;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Reduced motion updates the external animation value immediately.
      setText(fmt(v, dp, unit));
      done.current?.();
      return;
    }
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - t0) / 1500, 1);
      s.shown = from + (v - from) * (1 - Math.pow(1 - p, 3));
      setText(fmt(p < 1 ? s.shown : v, dp, unit));
      s.raf = p < 1 ? requestAnimationFrame(tick) : 0;
      if (p >= 1) done.current?.();
    };
    s.raf = requestAnimationFrame(tick);
  }, [value, unit]);

  // Stop on unmount; a value arriving later starts from where it stood.
  useEffect(
    () => () => {
      cancelAnimationFrame(st.current.raf);
      st.current.goal = null;
    },
    [],
  );
  return text;
}
