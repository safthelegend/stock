"use client";

import { watchPublicLog } from "@/lib/publicLog";
import { useEffect, useState, type ReactNode } from "react";
import BoxWall from "./BoxWall";
import DeliveryLog from "./DeliveryLog";
import LogCover from "./LogCover";
import { wellFormed, type LogRow } from "./logData";
import TrendChart from "./TrendChart";

/* The delivery log page's live part: loads the public log and hands it to
   the cover, the log and the progress chart.

   Firestore keeps it live (a delivery shows up, or turns Verified, without a
   reload); see watchPublicLog for what happens where that is slow or blocked.
   This page only reads. */

export default function LogApp({ trackingLink }: { trackingLink: ReactNode }) {
  const [rows, setRows] = useState<LogRow[] | null>(null); // null until the first load
  const [live, setLive] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(
    () =>
      watchPublicLog({
        onValue: (r, isLive) => {
          setRows(wellFormed(r));
          setLive(isLive);
        },
        onLost: () => {
          setLive(false);
          setFailed(true); // only shown while there are no rows
        },
      }),
    [],
  );

  return (
    <>
      <LogCover rows={rows} live={live} trackingLink={trackingLink} />
      <section id="log" className="wrap" aria-label="Delivery log">
        <DeliveryLog rows={rows} failed={failed} />
        {/* Progress: cumulative pounds from verified deliveries. */}
        <TrendChart rows={rows} />
        <BoxWall rows={rows} />
      </section>
    </>
  );
}
