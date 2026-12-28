"use client";

import { siteLabel } from "@/lib/data/dropoffs";
import { lbs, nextGoal } from "@/components/log/logData";
import CardboardBox from "@/components/site/CardboardBox";
import SiteLink from "@/components/site/SiteLink";
import { useLiveTracker } from "@/lib/hooks/useLiveTracker";
import Milestone from "./Milestone";

/* The hero's delivery receipt, with the open box standing on it: the total,
   the newest verified delivery, and a stub where the box walks from 0 to the
   next milestone. Everything on it is read from the public log; a field an
   entry doesn't have is left out. When a delivery is verified while the page
   is open, the stamp presses down once and the numbers change. */

/** "2026-12-23" -> "December 23" */
export function monthDay(iso: string): string {
  return new Date(iso + "T12:00:00").toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
  });
}

export default function LiveTracker() {
  const { totals, latest, failed, bumps } = useLiveTracker();
  const goal = totals && nextGoal(totals.lbs);
  const facts: [string, string | undefined][] = latest
    ? [
        ["From", latest.school],
        ["To", latest.site && siteLabel(latest.site)],
        ["Weight", latest.weightLbs ? lbs(latest.weightLbs) : undefined],
      ]
    : [];
  return (
    <div className="track">
      <Milestone lbs={totals && totals.lbs} />
      <CardboardBox
        key={bumps}
        className={"track-box" + (bumps ? " is-new" : "")}
        tone="green"
        open
        items="apple milk banana"
        aria-hidden
      />
      <div className="track-card" aria-live="polite">
        <div className="track-main">
          {failed && !totals ? (
            <p className="track-sorry">
              The live numbers didn’t load. <SiteLink href="/log">Open the delivery log</SiteLink>
            </p>
          ) : (
            <>
              <p className="track-number">
                {totals ? Math.round(totals.lbs).toLocaleString("en-US") : <>&nbsp;</>}
                {totals && <small> lbs</small>}
              </p>
              <p className="track-label">of food waste eliminated</p>
            </>
          )}
          {!(failed && !latest) && (
            <div className="track-last">
              <p className="track-date">
                {latest ? "Last delivery: " + monthDay(latest.date) : "Reading the delivery log"}
              </p>
              {latest && (
                <span key={bumps} className={"track-stamp" + (bumps ? " is-new" : "")}>
                  Verified
                </span>
              )}
              <dl>
                {facts.map(
                  ([k, v]) =>
                    v && (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ),
                )}
              </dl>
            </div>
          )}
        </div>
        <div className="track-stub">
          {totals && goal && (
            <div
              className="track-route"
              role="img"
              aria-label={`${Math.round(totals.lbs).toLocaleString("en-US")} of ${goal.toLocaleString("en-US")} pounds, the next milestone`}
            >
              <i style={{ "--at": totals.lbs / goal } as React.CSSProperties}>
                <CardboardBox tone="green" />
              </i>
              <span>0</span>
              <span>{goal.toLocaleString("en-US")} lbs</span>
            </div>
          )}
          <p className="track-foot">
            {totals && (
              <span>
                <b>{totals.count.toLocaleString("en-US")}</b> verified{" "}
                {totals.count === 1 ? "delivery" : "deliveries"}
              </span>
            )}
            <SiteLink href="/log">See every delivery</SiteLink>
          </p>
        </div>
      </div>
    </div>
  );
}
