"use client";

import { nextGoal } from "@/components/log/logData";
import SiteLink from "@/components/site/SiteLink";
import { watchPublicTotals, type PublicTotals } from "@/lib/publicLog";
import { useEffect, useRef, useState } from "react";
import Milestone from "./Milestone";

/* A market scale with the box on it, flat like the logo. The dial runs from 0
   to the next milestone; its needle and number roll up to the public log's
   total and keep up with it: when an admin verifies a delivery they move and
   the box hops (.is-bump). It only says "Updating live" while the live
   connection is up. */

const INK = "#22391a";
/** Nine ticks around the dial. */
const TICKS = Array.from({ length: 9 }, (_, i) => {
  const a = Math.PI * (1 + i / 8);
  const at = (r: number) =>
    (342 + r * Math.cos(a)).toFixed(1) + " " + (664 + r * Math.sin(a)).toFixed(1);
  return `M${at(229)} L${at(258)}`;
}).join(" ");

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

export default function HeroScale() {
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
  const goal = nextGoal(totals ? totals.lbs : 0);
  const full = totals ? Math.min(1, totals.lbs / goal) : 0;
  return (
    <div className="scale" ref={el} data-state={state}>
      <Milestone lbs={totals && totals.lbs} />
      <svg
        className="scale-art"
        viewBox="0 0 684 907"
        aria-hidden="true"
        stroke={INK}
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <g className="scale-box">
          <rect x="217" y="50" width="250" height="164" fill="#cfe4b0" />
          <rect x="202" y="7" width="280" height="48" rx="8" fill="#b0d08f" />
          <path d="M319 13 H365 V49 H319Z" fill="#eedcb6" stroke="none" />
          <path
            d="M261 135 L288 109 L315 135 M369 135 L396 109 L423 135"
            fill="none"
            strokeWidth="17"
          />
          <path d="M306 158 Q342 183 378 158" fill="none" stroke="#e8871e" strokeWidth="15" />
        </g>
        <path d="M296 300 H388 L400 344 H284Z" fill="#c85243" />
        <path d="M104 240 C120 290 190 309 262 309 H422 C494 309 564 290 580 240Z" fill="#dfe6ea" />
        <rect x="70" y="213" width="544" height="34" rx="17" fill="#ffffff" />
        <path d="M84 893 H160 M524 893 H600" strokeWidth="28" />
        <path
          d="M6 664 C6 474 150 332 342 332 C534 332 678 474 678 664 V842 Q678 882 638 882 H46 Q6 882 6 842Z"
          fill="#f9d262"
        />
        <path
          d="M58 664 C58 502 180 382 342 382 C504 382 626 502 626 664 V706 Q626 735 597 735 H87 Q58 735 58 706Z"
          fill="#fffaf1"
        />
        <path
          d="M98 664 A244 244 0 0 1 586 664"
          fill="none"
          stroke="#b3d391"
          strokeWidth="22"
          strokeLinecap="butt"
        />
        <path d={TICKS} fill="none" strokeWidth="6" />
        <path
          className="scale-needle"
          d="M112 664 L142 648 V680Z"
          fill="#c85243"
          strokeWidth="6"
          style={{ transform: `rotate(${(full * 180).toFixed(1)}deg)` }}
        />
      </svg>
      <div className="scale-dial">
        <p className="scale-status">
          <i aria-hidden="true" />
          {STATUS[state]}
        </p>
        <p className="scale-number">
          {pounds ? <Rolling value={pounds} /> : <span aria-hidden="true">–,–––</span>}
          <small aria-hidden="true">lbs</small>
          <span className="vh">{pounds ? pounds + " pounds" : "Loading the total"}</span>
        </p>
        <p className="scale-label">of food waste eliminated</p>
      </div>
      <p className="scale-ends" aria-hidden="true">
        <span>0</span>
        <span>{goal.toLocaleString("en-US")}</span>
      </p>
      <p className="scale-foot">
        {totals && (
          <span>
            {totals.count.toLocaleString("en-US")} verified{" "}
            {totals.count === 1 ? "delivery" : "deliveries"}
          </span>
        )}
        <SiteLink href="/log">See every delivery</SiteLink>
      </p>
    </div>
  );
}
