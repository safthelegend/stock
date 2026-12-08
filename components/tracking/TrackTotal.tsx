"use client";

import { TRK_FALLBACK_TOTALS } from "@/lib/data/tracking";
import { fetchPublicLog } from "@/lib/publicLog";
import { isReduced } from "@/lib/stb/motion";
import { useEffect, useRef, useState, type ReactNode } from "react";

/* "Every box, so far": the totals typed in as a fallback, replaced with the
   current ones from the public log, counted up once the card is on screen
   (quickly at first, slowing for the last few pounds). */

const fmt = (n: number) => n.toLocaleString("en-US");

export default function TrackTotal({ button }: { button: ReactNode }) {
  const [lbs, setLbs] = useState(TRK_FALLBACK_TOTALS.lbs);
  const [count, setCount] = useState(TRK_FALLBACK_TOTALS.count);
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let totals: { lbs: number; count: number } | null = null,
      done = false,
      cardSeen = false,
      raf = 0;
    const ctrl = new AbortController();
    function countUp() {
      if (done || !totals || !cardSeen) return;
      done = true;
      setCount(totals.count);
      if (isReduced()) {
        setLbs(totals.lbs);
        return;
      }
      const t0 = performance.now(),
        goal = totals.lbs;
      const tick = (now: number) => {
        const p = Math.min((now - t0) / 1800, 1),
          v = goal * (1 - Math.pow(1 - p, 5));
        setLbs(Math.round(p < 1 ? v : goal));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      tick(t0);
    }
    let io: IntersectionObserver | undefined;
    if ("IntersectionObserver" in window && card.current) {
      io = new IntersectionObserver(
        (es, o) => {
          if (es[0].isIntersecting) {
            o.disconnect();
            cardSeen = true;
            countUp();
          }
        },
        { threshold: 0.5 },
      );
      io.observe(card.current);
    } else cardSeen = true;
    fetchPublicLog(ctrl.signal)
      .then((rows) => {
        const ok = rows.filter((r) => r.status === "accepted" && typeof r.weightLbs === "number");
        totals = {
          lbs: Math.round(ok.reduce((t, r) => t + (r.weightLbs as number), 0) * 10) / 10,
          count: ok.length,
        };
        countUp();
      })
      .catch(() => {
        /* the typed totals stand */
      });
    return () => {
      ctrl.abort();
      io?.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="trk-total" ref={card}>
      <p className="trk-end-tag">Every box, so far</p>
      <p className="trk-total-n">
        <span id="trkLbs">{fmt(lbs)}</span>
        <small>lbs</small>
      </p>
      <p className="trk-total-l" id="trkTotalLabel">
        of food waste eliminated, from <span id="trkCount">{fmt(count)}</span>{" "}
        <span id="trkWord">{count === 1 ? "verified delivery" : "verified deliveries"}</span>.
      </p>
      {button}
    </div>
  );
}
