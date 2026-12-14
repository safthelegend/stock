"use client";

import { fetchPublicLog, type PublicLogRow } from "@/lib/publicLog";
import { useEffect, useRef, useState, type ReactNode } from "react";
import DeliveryLog from "./DeliveryLog";
import LogCover from "./LogCover";
import { wellFormed, type LogRow } from "./logData";
import TrendChart from "./TrendChart";

/* The delivery log page's live part: loads the public log and hands it to
   the cover, the log and the progress chart.

   Fast first: one plain request (fetchPublicLog) fills the log in a fraction
   of a second, even where Firebase's live connection is slow or blocked.
   Then Firestore keeps it live (a delivery shows up, or turns Verified,
   without a reload), and its rows win. This page only reads. */

export default function LogApp({ trackingLink }: { trackingLink: ReactNode }) {
  const [rows, setRows] = useState<LogRow[] | null>(null); // null until the first load
  const [live, setLive] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);
  const hasRows = useRef(false);

  useEffect(() => {
    const ac = new AbortController();
    let isLive = false,
      off = false,
      unsub: (() => void) | null = null;
    const show = (r: PublicLogRow[]) => {
      hasRows.current = true;
      setRows(wellFormed(r));
    };
    const fail = () => {
      if (!hasRows.current) setFailed(true);
    }; // the quick fetch already filled it in

    fetchPublicLog(ac.signal)
      .then((r) => {
        if (!isLive && !off) show(r);
      })
      .catch((err) => {
        if (!off) console.warn("Delivery log, quick fetch:", err?.message || err);
      });

    // The Firestore SDK loads on its own; if it never does, say so after 10 s.
    const t = setTimeout(fail, 10000);
    Promise.all([import("firebase/firestore"), import("@/lib/firebase")]).then(
      ([fs, fb]) => {
        clearTimeout(t);
        if (off) return;
        unsub = fs.onSnapshot(
          fs.collection(fb.getDb(), "publicLog"),
          (snap) => {
            isLive = true;
            setLive(true);
            show(snap.docs.map((d) => ({ ...d.data(), id: d.id })));
          },
          (err) => {
            console.error(err);
            setLive(false);
            fail();
          },
        );
      },
      (err) => {
        console.error(err);
      },
    );

    return () => {
      off = true;
      ac.abort();
      clearTimeout(t);
      unsub?.();
    };
  }, []);

  return (
    <>
      <LogCover rows={rows} live={live} trackingLink={trackingLink} />
      <section id="log" className="wrap" aria-label="Delivery log">
        <DeliveryLog rows={rows} failed={failed} />
        {/* Progress: cumulative pounds from verified deliveries. */}
        <TrendChart rows={rows} />
      </section>
    </>
  );
}
