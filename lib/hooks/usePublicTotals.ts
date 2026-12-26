import { readPublicTotals, type PublicTotals } from "@/lib/publicLog";
import { useEffect, useState } from "react";

/** The delivery log's totals: null until they load, "failed" if they can't.
    There is no typed-in stand-in, so a page never shows an out-of-date total. */
export function usePublicTotals(): PublicTotals | "failed" | null {
  const [totals, setTotals] = useState<PublicTotals | "failed" | null>(null);
  useEffect(() => {
    const ac = new AbortController();
    readPublicTotals(ac.signal).then(
      (t) => {
        if (!ac.signal.aborted) setTotals(t);
      },
      (err) => {
        if (ac.signal.aborted) return;
        console.warn("Delivery totals:", err?.message || err);
        setTotals("failed");
      },
    );
    return () => ac.abort();
  }, []);
  return totals;
}
