"use client";

import { lbs, nextGoal } from "@/components/log/logData";
import { monthDay } from "@/components/home/LiveTracker";
import CardboardBox from "@/components/site/CardboardBox";
import SiteLink from "@/components/site/SiteLink";
import { useLiveTracker } from "@/lib/hooks/useLiveTracker";
import type { CSSProperties } from "react";

/* Tracker idea B: a pantry shelf that fills up, eight boxes to the next
   milestone. The last box is filled exactly as far as the real total. */

const BOXES = 8;

export default function PantryShelf() {
  const { totals, latest, failed } = useLiveTracker();
  const each = totals ? nextGoal(totals.lbs) / BOXES : 0;
  return (
    <div className="shelf-t">
      <div className="sh-sign">
        <p className="track-number">
          {totals ? Math.round(totals.lbs).toLocaleString("en-US") : <>&nbsp;</>}
          {totals && <small> lbs</small>}
        </p>
        <p className="track-label">
          {failed && !totals ? "The live numbers didn’t load" : "of food waste eliminated"}
        </p>
      </div>
      <div className="sh-case">
        {[0, 1].map((row) => (
          <div className="sh-row" key={row} aria-hidden="true">
            {Array.from({ length: BOXES / 2 }, (_, i) => {
              const n = row * (BOXES / 2) + i,
                full = totals ? Math.max(0, Math.min(1, totals.lbs / each - n)) : 0;
              return (
                <span className="sh-slot" key={n} style={{ "--full": full } as CSSProperties}>
                  <CardboardBox tone="green" className="sh-ghost" />
                  <CardboardBox tone="green" className="sh-box" />
                </span>
              );
            })}
          </div>
        ))}
        <div className="sh-tags">
          {latest && (
            <p>
              <b>Last delivery: {monthDay(latest.date)}</b>
              <span>
                {latest.weightLbs ? lbs(latest.weightLbs) : "Food"}
                {latest.school && " from " + latest.school}
              </span>
            </p>
          )}
          {totals && (
            <p>
              <b>{totals.count.toLocaleString("en-US")} deliveries</b>
              <SiteLink href="/log">See every one</SiteLink>
            </p>
          )}
        </div>
      </div>
      {totals && (
        <p className="sh-foot">Each box is {each.toLocaleString("en-US")} lbs of rescued food.</p>
      )}
    </div>
  );
}
