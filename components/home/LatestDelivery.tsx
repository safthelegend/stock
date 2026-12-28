"use client";

import { siteLabel } from "@/lib/data/dropoffs";
import { monthDay } from "./LiveTracker";
import { latestDelivery, lbs, wellFormed, type LogRow } from "@/components/log/logData";
import SiteLink from "@/components/site/SiteLink";
import { fetchPublicPhoto, readNewestRows } from "@/lib/publicLog";
import { useEffect, useState } from "react";

/* The photo from the newest verified delivery, large, with its shipping
   label over the corner. A field the entry doesn't have is left out. */

export default function LatestDelivery() {
  const [row, setRow] = useState<LogRow | null>(null);
  const [failed, setFailed] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [noPhoto, setNoPhoto] = useState(false);

  useEffect(() => {
    const ac = new AbortController();
    (async () => {
      const latest = latestDelivery(wellFormed(await readNewestRows(ac.signal)));
      if (ac.signal.aborted) return;
      if (!latest) {
        setFailed(true);
        return;
      }
      setRow(latest);
      if (!latest.photo) {
        setNoPhoto(true);
        return;
      }
      const src = await fetchPublicPhoto(latest.id, ac.signal).catch(() => null);
      if (ac.signal.aborted) return;
      if (src) setPhoto(src);
      else setNoPhoto(true);
    })().catch((err) => {
      if (ac.signal.aborted) return;
      console.warn("Latest delivery:", err?.message || err);
      setFailed(true);
    });
    return () => ac.abort();
  }, []);

  return (
    <div className={"latest" + (noPhoto || failed ? " no-photo" : "")} aria-busy={!row && !failed}>
      <div className="latest-photo">
        {photo && <img src={photo} alt="The food from this delivery" />}
      </div>
      <div className="latest-tag">
        <h2 id="latestHd">Latest delivery</h2>
        {!row && (
          <p>
            {failed ? "This one didn’t load. Every delivery is on the log." : "Reading the log"}
          </p>
        )}
        {row && (
          <p>
            {row.weightLbs ? lbs(row.weightLbs) : "Food"}
            {row.school && " from " + row.school}
            {row.site && " to " + siteLabel(row.site)}, {monthDay(row.date)}.
          </p>
        )}
        <SiteLink className="text-link" href="/log">
          See every delivery
        </SiteLink>
      </div>
    </div>
  );
}
