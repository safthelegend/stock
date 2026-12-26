import { latestDelivery, wellFormed, type LogRow } from "@/components/log/logData";
import { readNewestRows, watchPublicTotals, type PublicTotals } from "@/lib/publicLog";
import { useEffect, useRef, useState } from "react";

export interface LiveTracker {
  totals: PublicTotals | null;
  latest: LogRow | null;
  /** neither the totals nor the newest delivery could be read */
  failed: boolean;
  /** goes up by one each time a new delivery is verified while you watch */
  bumps: number;
}

/** The public log's totals, kept live, and its newest verified delivery. */
export function useLiveTracker(): LiveTracker {
  const [totals, setTotals] = useState<PublicTotals | null>(null);
  const [latest, setLatest] = useState<LogRow | null>(null);
  const [failed, setFailed] = useState(false);
  const [bumps, setBumps] = useState(0);
  const seen = useRef<number | null>(null);

  useEffect(() => {
    const ac = new AbortController();
    const readLatest = () =>
      readNewestRows(ac.signal)
        .then((rows) => {
          if (!ac.signal.aborted) setLatest(latestDelivery(wellFormed(rows)) || null);
        })
        .catch((err) => {
          if (!ac.signal.aborted) console.warn("Latest delivery:", err?.message || err);
        });
    readLatest();
    const stop = watchPublicTotals({
      onValue: (t) => {
        if (seen.current !== null && t.count > seen.current) {
          setBumps((n) => n + 1);
          readLatest();
        }
        seen.current = t.count;
        setTotals(t);
        setFailed(false);
      },
      onLost: () => {
        if (seen.current === null) setFailed(true);
      },
    });
    return () => {
      ac.abort();
      stop();
    };
  }, []);
  return { totals, latest, failed, bumps };
}
