"use client";

import { lbs } from "@/components/log/logData";
import { usePublicTotals } from "@/lib/hooks/usePublicTotals";

/** The delivery log's totals as one line of text. The line keeps its height
    while they load, and stays empty if they can't. */
export default function HeroTotals() {
  const totals = usePublicTotals();
  return (
    <p className="hero-totals">
      {totals && totals !== "failed" && (
        <>
          {lbs(totals.lbs)} of food waste eliminated in {totals.count.toLocaleString("en-US")}{" "}
          verified {totals.count === 1 ? "delivery" : "deliveries"}.
        </>
      )}
    </p>
  );
}
