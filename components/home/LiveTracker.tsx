"use client";

import CardboardBox from "@/components/site/CardboardBox";
import SiteLink from "@/components/site/SiteLink";
import { watchPublicTotals, type PublicTotals } from "@/lib/publicLog";
import { useEffect, useRef, useState } from "react";
import Milestone from "./Milestone";

/* The live tracker: a delivery ticket with the open box standing on it. Its number
   rolls up to the public log's total and keeps up with it: when an admin
   verifies a delivery it moves and the box hops (.is-bump). It only says
   "Updating live" while the live connection is up. */

type State = "loading" | "live" | "fresh" | "offline";
const STATUS: Record<State, string> = {
  loading: "Loading",
  live: "Updating live",
  fresh: "Up to date",
  offline: "Live updates paused",
};

/** A number whose digits roll into place, like an odometer. */
function Rolling({ value }: { value: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    // Start every wheel at 0, then let them roll on the next frame.
    let r2 = 0;
    const r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => setOn(true));
    });
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, []);
  const chars = value.split("");
  return (
    <span className="roll" aria-hidden="true">
      {chars.map((c, i) => {
        const place = chars.length - i; // from the right, so 9,999 can grow
        if (!/\d/.test(c))
          return (
            <span key={place} className="roll-sep">
              {c}
            </span>
          );
        return (
          <span key={place} className="roll-digit">
            <span
              style={{
                transform: `translateY(${on ? -Number(c) * 10 : 0}%)`,
                transitionDelay: i * 90 + "ms",
              }}
            >
              {"0123456789".split("").map((d) => (
                <i key={d}>{d}</i>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}

export default function LiveTracker() {
  const [totals, setTotals] = useState<PublicTotals | null>(null);
  const [state, setState] = useState<State>("loading");
  const el = useRef<HTMLDivElement>(null);
  const seen = useRef<number | null>(null);

  useEffect(
    () =>
      watchPublicTotals({
        onValue: (t, live) => {
          if (seen.current !== null && t.lbs > seen.current) {
            const art = el.current?.closest(".hero-art");
            art?.classList.remove("is-bump");
            void el.current?.offsetWidth;
            art?.classList.add("is-bump");
          }
          seen.current = t.lbs;
          setTotals(t);
          setState(live ? "live" : "fresh");
        },
        onLost: () => setState(seen.current === null ? "offline" : "fresh"),
      }),
    [],
  );

  const pounds = totals && Math.round(totals.lbs).toLocaleString("en-US");
  return (
    <div className="track" ref={el} data-state={state}>
      <Milestone lbs={totals && totals.lbs} />
      <CardboardBox className="track-box" tone="green" open items="apple milk banana" aria-hidden />
      <div className="track-card">
        <div className="track-main">
          <p className="track-status">
            <i aria-hidden="true" />
            {STATUS[state]}
          </p>
          <p className="track-number">
            {pounds ? <Rolling value={pounds} /> : <span aria-hidden="true">–,–––</span>}
            <small aria-hidden="true">lbs</small>
            <span className="vh">{pounds ? pounds + " pounds" : "Loading the total"}</span>
          </p>
          <p className="track-label">of food waste eliminated</p>
        </div>
        <div className="track-stub">
          {totals && (
            <p>
              <b>{totals.count.toLocaleString("en-US")}</b> verified{" "}
              {totals.count === 1 ? "delivery" : "deliveries"}
            </p>
          )}
          <SiteLink href="/log">See every delivery</SiteLink>
        </div>
      </div>
    </div>
  );
}
