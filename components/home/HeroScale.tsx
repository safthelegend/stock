"use client";

import { nextGoal } from "@/components/log/logData";
import SiteLink from "@/components/site/SiteLink";
import { watchPublicTotals, type PublicTotals } from "@/lib/publicLog";
import { useEffect, useRef, useState } from "react";
import Milestone from "./Milestone";

/* A market scale with the box on it, flat like the logo. The bar runs from 0
   to the next milestone; it fills and its number rolls up to the public log's
   total and keep up with it: when an admin verifies a delivery they move and
   the box hops (.is-bump). It only says "Updating live" while the live
   connection is up. */

const INK = "#22391a";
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
  const goal = nextGoal(totals ? totals.lbs : 0); // where the bar ends
  const full = totals ? Math.min(1, totals.lbs / goal) : 0;
  return (
    <div className="scale" ref={el} data-state={state}>
      <Milestone lbs={totals && totals.lbs} />
      <svg
        className="scale-art"
        viewBox="0 0 684 716"
        aria-hidden="true"
        stroke={INK}
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <g className="scale-box">
          <rect x="200" y="56" width="284" height="180" fill="#cfe4b0" />
          <rect x="182" y="7" width="320" height="56" rx="9" fill="#b0d08f" />
          <path d="M315 13 H369 V57 H315Z" fill="#eedcb6" stroke="none" />
          <path
            d="M251 158 L283 127 L315 158 M369 158 L401 127 L433 158"
            fill="none"
            strokeWidth="19"
          />
          <path d="M302 184 Q342 213 382 184" fill="none" stroke="#e8871e" strokeWidth="17" />
        </g>
        <path d="M252 262 H432 V310 H252Z" fill="#dfe6ea" />
        <rect x="112" y="232" width="460" height="38" rx="19" fill="#ffffff" />
        <path d="M106 700 H180 M504 700 H578" strokeWidth="28" />
        <path
          className="scale-body"
          d="M146 300 H538 Q568 300 576 330 L654 632 Q668 690 612 690 H72 Q16 690 30 632 L108 330 Q116 300 146 300Z"
        />
        <rect x="142" y="334" width="400" height="226" rx="24" fill="#fffaf1" />
        <rect x="96" y="587" width="492" height="38" rx="19" fill="#fffaf1" />
        <path
          className="scale-fill"
          d="M115 606 H569"
          fill="none"
          stroke="#7dba57"
          strokeWidth="26"
          pathLength="100"
          style={{ strokeDasharray: `${(full * 100).toFixed(1)} 200`, opacity: full ? 1 : 0 }}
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
