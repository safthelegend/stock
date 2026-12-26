"use client";

import { latestDelivery, lbs, longDay, wellFormed, type LogRow } from "@/components/log/logData";
import SiteLink from "@/components/site/SiteLink";
import { fetchPublicPhoto, readNewestRows } from "@/lib/publicLog";
import { useEffect, useState } from "react";

/* The newest verified delivery on the public log: its photo, school, drop-off,
   weight and date. A field the entry doesn't have is left out. */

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
      if (!latest.photo) return;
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

  const facts: [string, string | undefined][] = row
    ? [
        ["School", row.school],
        ["Drop-off", row.site],
        ["Weight", lbs(row.weightLbs)],
        ["Date", longDay(row.date)],
      ]
    : [];
  const hasPhoto = !!row?.photo && !noPhoto;

  return (
    <div className={"latest" + (hasPhoto ? " has-photo" : "")} aria-busy={!row && !failed}>
      {hasPhoto && (
        <div className="latest-photo">
          {photo && <img src={photo} alt="The food from this delivery" />}
        </div>
      )}
      <div className="latest-info">
        {!row && (
          <p className="latest-note">
            {failed ? "The latest delivery didn’t load." : "Loading the latest delivery…"}
          </p>
        )}
        {row && (
          <dl>
            {facts.map(
              ([label, value]) =>
                value && (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ),
            )}
          </dl>
        )}
        <SiteLink className="text-link" href="/log">
          See every delivery
        </SiteLink>
      </div>
    </div>
  );
}
