"use client";

import SiteLink from "@/components/site/SiteLink";
import { watchPublicTotals, type PublicTotals } from "@/lib/publicLog";
import { useEffect, useRef, useState } from "react";
import Milestone from "./Milestone";

/* The live tracker: a delivery ticket with Stocky sitting on it. Its number
   rolls up to the public log's total and keeps up with it: when an admin
   verifies a delivery it moves and he hops (.is-bump). It only says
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
      {/* Stocky, exactly as in the logo, with a cream edge so his outline
          shows on the green. */}
      <svg
        className="track-stocky"
        viewBox="96 172 888 735"
        aria-hidden="true"
        fill="none"
        stroke="#3b592a"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="96" y="172" width="888" height="735" rx="136" fill="#ecf3e1" stroke="none" />
        <rect x="150.5" y="226" width="779" height="627" rx="84" strokeWidth="41" />
        <path d="M150.5 431.5 H929.5" strokeWidth="40" />
        <path d="M301 636 L375.5 562 L450 636 M630 636 L704.5 562 L779 636" strokeWidth="50" />
        <path d="M421 702 Q539.5 785 658 702" stroke="#db8d3c" strokeWidth="36" />
      </svg>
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
