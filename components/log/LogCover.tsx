"use client";

import CardboardBox, { type CardboardBoxHandle } from "@/components/site/CardboardBox";
import { SAFE_MAX_F, summary } from "@/lib/stb/tempchart";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { latestDelivery, lbs, nextGoal, shortDay, verifiedTotal, type LogRow } from "./logData";
import { useCounter } from "./useCounter";

/* The cover. The figures, the milestone and the label on the box are all
   filled in from the same public log the rest of the page reads; nothing in
   them is typed in by hand.

   The milestone bar (the total against the next milestone, with a little box
   riding the end of the fill) and the shipping label on the big box, which
   shows the latest verified delivery: where it came from, where it went, its
   weight and date. The temperature tag shows a real reading only when that
   delivery has a published temperature log that stayed cold; otherwise it is
   the handling mark every box carries. */

/** Bars for the label, drawn from the delivery's id so each one is its own. */
function barcode(seed: string): { x: number; w: number }[] {
  let h = 0,
    x = 0;
  const out: { x: number; w: number }[] = [];
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  while (x < 196) {
    h = (h * 1103515245 + 12345) >>> 0; // float math, as the original (not imul)
    const w = 1 + ((h >>> 16) % 4),
      gap = 1 + ((h >>> 8) % 3);
    out.push({ x, w });
    x += w + gap;
  }
  return out;
}

export default function LogCover({
  rows,
  live,
  failed,
  trackingLink,
}: {
  rows: LogRow[] | null;
  live: boolean | null;
  failed: boolean;
  trackingLink: ReactNode;
}) {
  const hero = useRef<CardboardBoxHandle>(null);
  const ok = useMemo(() => (rows || []).filter((r) => r.status === "accepted"), [rows]);
  const total = rows ? verifiedTotal(rows) : null;

  const statLbs = useCounter(total, { onDone: () => hero.current?.burst() });
  const statCount = useCounter(rows ? ok.length : null);
  const statPending = useCounter(rows ? rows.length - ok.length : null);

  const goal = total === null ? null : nextGoal(total);
  const p = total === null || goal === null ? 0 : Math.min(1, total / goal);
  // From empty, on the next frame, so the fill and its rider slide in.
  const [pShown, setPShown] = useState<number | null>(null);
  useEffect(() => {
    if (total === null) return;
    let r2 = 0;
    const r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => setPShown(p));
    });
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, [p, total]);

  const latest = useMemo(() => latestDelivery(rows || []), [rows]);
  const bars = useMemo(() => (latest ? barcode(String(latest.id)) : []), [latest]);
  const t = latest ? summary(latest.temps) : null;
  const tempText =
    t && !t.over
      ? "Stayed ≤" + Math.ceil(t.maxF) + "°F · packed cold"
      : "Keep cold ≤" + SAFE_MAX_F + "°F";

  return (
    <header id="top" className="cover" aria-labelledby="coverHd">
      <div className="wrap cover-grid">
        <div className="cover-copy">
          <p
            className="cover-kicker"
            id="liveKicker"
            data-live={live === null ? undefined : live ? "on" : "off"}
          >
            <i aria-hidden="true"></i>
            <span id="liveText">
              {live
                ? "Updating live"
                : live === null
                  ? "Loading"
                  : rows
                    ? "Up to date"
                    : "The numbers didn’t load. Try reloading."}
            </span>
          </p>
          <h1 className="cover-title" id="coverHd">
            <span>Every box,</span> <span>on the record.</span>
          </h1>
          <p className="cover-line">
            Every delivery from every school is weighed, checked by an admin and posted here with
            its date, weight and status. Nothing gets counted until it’s verified.
          </p>
          <ul className="stubs" aria-live="polite">
            <li className="stub">
              <p className="stub-n">
                <span id="statLbs">{statLbs}</span>
                <small>lbs</small>
              </p>
              <p className="stub-l">food waste eliminated</p>
            </li>
            <li className="stub">
              <p className="stub-n" id="statCount">
                {statCount}
              </p>
              <p className="stub-l">verified deliveries</p>
            </li>
            <li className="stub">
              <p className="stub-n" id="statPending">
                {statPending}
              </p>
              <p className="stub-l">awaiting review</p>
            </li>
          </ul>
          <div
            className="mile"
            id="mile"
            hidden={total === null}
            style={
              pShown === null ? undefined : ({ "--p": pShown.toFixed(4) } as React.CSSProperties)
            }
          >
            <p className="mile-head" id="mileLbl">
              <span>
                Next milestone ·{" "}
                <b id="mileGoal">{goal === null ? "" : goal.toLocaleString("en-US") + " lbs"}</b>
              </span>
              <span id="milePct">
                {total === null ? "" : Math.min(99, Math.round(p * 100)) + "%"}
              </span>
            </p>
            <div
              className="mile-track"
              id="mileTrack"
              role="progressbar"
              aria-labelledby="mileLbl"
              aria-valuemin={0}
              aria-valuemax={goal ?? undefined}
              aria-valuenow={total ?? undefined}
              aria-valuetext={
                total === null || goal === null
                  ? undefined
                  : lbs(total) + " of " + goal.toLocaleString("en-US") + " lbs"
              }
            >
              <div className="mile-fill"></div>
              <CardboardBox className="mile-rider" faceOnly data-face-only="" />
            </div>
          </div>
          <div className="cover-actions">
            <a className="cover-btn" href="#log">
              See every delivery
            </a>
            {trackingLink}
          </div>
        </div>
        <div className="cover-art">
          <CardboardBox
            ref={hero}
            as="div"
            id="heroBox"
            boxClassName="bx-main"
            label="The Stock The Block mascot: a smiling cardboard box with the latest delivery's shipping label on it"
          />
          <p className="temp-pill" id="tempPill">
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M12 2v20M4.9 6l14.2 12M19.1 6 4.9 18M9 3.5 12 6l3-2.5M9 20.5l3-2.5 3 2.5" />
            </svg>
            <span id="tempText">{tempText}</span>
          </p>
          <section
            className="ship"
            id="ship"
            aria-label="Latest verified delivery"
            data-state={latest ? undefined : "loading"}
            hidden={(!!rows || failed) && !latest}
          >
            <p className="ship-hd">
              <span>Stock The Block</span>
              <span>Latest</span>
            </p>
            <dl>
              <dt>From</dt>
              <dd id="shipFrom">{latest ? latest.school || "Not recorded" : "Loading…"}</dd>
              <dt>To</dt>
              <dd id="shipTo">{latest ? latest.site || "Not recorded" : "Loading…"}</dd>
            </dl>
            <div className="ship-row">
              <dl>
                <dt>Wt</dt>
                <dd id="shipWt">{latest ? lbs(latest.weightLbs) : "–"}</dd>
              </dl>
              <dl>
                <dt>Date</dt>
                <dd id="shipDate">{latest ? shortDay(latest.date) : "–"}</dd>
              </dl>
            </div>
            <svg
              className="ship-code"
              id="shipCode"
              viewBox="0 0 200 24"
              preserveAspectRatio="none"
              aria-hidden="true"
              data-id={latest?.id}
            >
              {bars.map((b) => (
                <rect key={b.x} x={b.x} y="0" width={b.w} height="24" />
              ))}
            </svg>
            <span className="stamp-verified" id="shipStamp" hidden={!latest}>
              Verified
            </span>
          </section>
        </div>
      </div>
    </header>
  );
}
