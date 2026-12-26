"use client";

import { usePublicTotals } from "@/lib/hooks/usePublicTotals";
import { isReduced } from "@/lib/stb/motion";
import { useEffect, useRef, useState, type ReactNode } from "react";

/* "Every box, so far": the public log's totals, counted up once the card is
   on screen (quickly at first, slowing for the last few pounds). */

const fmt = (n: number) => n.toLocaleString("en-US");

export default function TrackTotal({ button }: { button: ReactNode }) {
  const totals = usePublicTotals();
  const goal = totals && totals !== "failed" ? totals.lbs : null;
  const [counting, setCounting] = useState<number | null>(null);
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (goal === null || isReduced() || !card.current || !("IntersectionObserver" in window))
      return;
    let raf = 0;
    const io = new IntersectionObserver(
      (es) => {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const tick = (now: number) => {
          const p = Math.min(Math.max(0, now - t0) / 1800, 1);
          setCounting(p < 1 ? Math.round(goal * (1 - Math.pow(1 - p, 5))) : null);
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        tick(t0);
      },
      { threshold: 0.5 },
    );
    io.observe(card.current);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [goal]);

  return (
    <div className="trk-total" ref={card}>
      <p className="trk-end-tag">Every box, so far</p>
      {totals !== "failed" && (
        <>
          <p className="trk-total-n">
            <span id="trkLbs">{goal === null ? "…" : fmt(counting ?? goal)}</span>
            <small>lbs</small>
          </p>
          <p className="trk-total-l" id="trkTotalLabel">
            of food waste eliminated
            {totals && (
              <>
                , from {fmt(totals.count)}{" "}
                {totals.count === 1 ? "verified delivery" : "verified deliveries"}
              </>
            )}
            .
          </p>
        </>
      )}
      {button}
    </div>
  );
}
