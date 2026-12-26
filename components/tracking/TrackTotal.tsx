"use client";

import { usePublicTotals } from "@/lib/hooks/usePublicTotals";
import type { ReactNode } from "react";

/* "Every box, so far": the public log's totals, shown as they are. */

const fmt = (n: number) => n.toLocaleString("en-US");

export default function TrackTotal({ button }: { button: ReactNode }) {
  const totals = usePublicTotals();
  const goal = totals && totals !== "failed" ? totals.lbs : null;

  return (
    <div className="trk-total">
      <p className="trk-end-tag">Every box, so far</p>
      {totals !== "failed" && (
        <>
          <p className="trk-total-n">
            <span id="trkLbs">{goal === null ? "…" : fmt(goal)}</span>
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
