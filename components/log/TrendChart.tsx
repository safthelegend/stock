"use client";

import { isReduced } from "@/lib/stb/motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { LogRow } from "./logData";
import {
  RANGES,
  RANGE_KEY,
  SHOW_PACE,
  fmtDay,
  fmtLbs,
  model,
  modelKey,
  otherYear,
  type TrendModel,
} from "./trendModel";
import TrendSvg, { chartLabel } from "./TrendSvg";
import { useCounter } from "./useCounter";

/* Progress: the running total of pounds from verified deliveries, drawn as
   one smooth line (then, with SHOW_PACE, a dotted projection at our recent
   pace up to the next milestone, with a soft band for how much sooner or
   later it could land). Redrawn whenever the log changes. The first time it
   scrolls into view it draws itself in. Buttons above it pick how far back
   it shows. */

interface DrawReq {
  n: number;
  animate: boolean;
  intro: boolean;
  W: number;
  H: number;
  m: TrendModel | null;
}

export default function TrendChart({ rows }: { rows: LogRow[] | null }) {
  const [span, setSpan] = useState(0);
  const [req, setReq] = useState<DrawReq | null>(null);
  const [drawnRequest, setDrawnRequest] = useState<number | null>(null);
  const section = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const st = useRef({
    n: 0,
    played: false,
    visible: false,
    key: "",
    goal: null as number | null,
    lastW: 0,
  });

  // The range picked last time on this device (after hydration).
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(RANGE_KEY));
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Restores the saved browser range after hydration.
      if (RANGES.some((r) => r.days === saved)) setSpan(saved);
    } catch {}
  }, []);

  const data = useMemo(() => (rows ? model(rows, span) : null), [rows, span]);
  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const draw = useCallback((animate: boolean, intro = false, m = dataRef.current) => {
    const el = host.current;
    st.current.n++;
    setReq({
      n: st.current.n,
      animate: animate && !isReduced(),
      intro,
      W: el ? el.clientWidth : 0,
      H: el ? el.clientHeight : 0,
      m,
    });
  }, []);

  // The log changed: redraw (passing a milestone while the page is open
  // plays the moment again), or wait until the chart is in view.
  useEffect(() => {
    if (!rows) return;
    const s = st.current,
      k = modelKey(data, span);
    if (k === s.key) return;
    s.key = k;
    const prevGoal = s.goal;
    s.goal = data ? data.goal : null;
    if (s.played) draw(!!data && prevGoal !== null && data.goal > prevGoal, false, data);
    else if (s.visible || !("IntersectionObserver" in window)) {
      s.played = true;
      draw(true, false, data);
    }
  }, [rows, data, span, draw]);

  useEffect(() => {
    const s = st.current;
    const io =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            (es) => {
              s.visible = es[0].isIntersecting;
              if (s.visible && s.key && !s.played) {
                s.played = true;
                draw(true);
              }
            },
            { threshold: 0.35 },
          )
        : null;
    if (io && section.current) io.observe(section.current);
    const ro =
      "ResizeObserver" in window
        ? new ResizeObserver(() => {
            const w = host.current ? host.current.clientWidth : 0;
            if (s.played && w && w !== s.lastW) {
              s.lastW = w;
              draw(false);
            }
          })
        : null;
    if (ro && host.current) ro.observe(host.current);
    return () => {
      io?.disconnect();
      ro?.disconnect();
    };
  }, [draw]);

  const pick = (days: number) => {
    if (days === span) return;
    setSpan(days);
    try {
      localStorage.setItem(RANGE_KEY, String(days));
    } catch {}
    if (!rows) return;
    const m = model(rows, days),
      s = st.current;
    s.key = modelKey(m, days);
    s.goal = m ? m.goal : null;
    s.played = true;
    draw(false, true, m);
  };

  const onDrawn = useCallback(() => setDrawnRequest(req?.n ?? null), [req?.n]);
  const m = req?.m ?? null;
  const empty = !req
    ? ""
    : !m
      ? "The chart starts with the first verified delivery."
      : !m.now
        ? "No verified deliveries in the last " + m.span + " days."
        : "";
  const canDraw = !!req && !!m && !empty && req.W >= 120 && !!req.H; // too narrow to draw (e.g. mid-resize): nothing
  const drawn = Boolean(req && (empty || (canDraw && !req.animate) || drawnRequest === req.n));

  // The header: what the whole log (or the picked range) adds up to.
  const total = useCounter(rows ? (data ? data.total : 0) : null, { empty: "0" });
  const yr = (n: number | null) => (n === null ? false : otherYear(n));
  let spanLine: React.ReactNode = "";
  if (data) {
    if (!data.span) spanLine = "Since " + fmtDay(data.since, true);
    else if (!data.now) spanLine = "Nothing new in the last " + data.span + " days";
    else
      spanLine = (
        <>
          <b>{"+" + fmtLbs(data.total - data.start) + " lbs"}</b>
          {" in the last " + data.span + " days"}
        </>
      );
  }
  const pace = !data
    ? ""
    : !SHOW_PACE
      ? data.count +
        (data.count === 1 ? " verified delivery · " : " verified deliveries · ") +
        fmtLbs(data.total) +
        " lbs"
      : data.rate > 0
        ? "Our pace: about " +
          fmtLbs(data.rate >= 10 ? Math.round(data.rate) : data.rate) +
          " lbs per delivery day" +
          (data.recent > 1 ? ", over the last " + data.recent + " delivery days" : "")
        : "No new deliveries lately";
  const withEta = !!data && SHOW_PACE && data.eta !== null && data.etaDate !== null;

  return (
    <section
      className={"trend" + (drawn ? " is-drawn" : "")}
      id="trend"
      aria-labelledby="trendHd"
      hidden={!rows}
      ref={section}
    >
      <div className="trend-head">
        <div className="trend-now">
          <h2 className="trend-kicker" id="trendHd">
            Food waste eliminated
          </h2>
          <p className="trend-total">
            <span id="trendTotal">{total}</span>
            <span className="u"> lbs</span>
          </p>
          <p className="trend-pace" id="trendPace">
            {pace}
          </p>
        </div>
        <div className="trend-goal">
          <p className="trend-kicker">Next milestone</p>
          <p className="trend-goal-v">
            <span id="trendGoal">
              {!rows ? "" : data ? fmtLbs(data.goal) + " lbs" : "First delivery"}
            </span>{" "}
            <span className="trend-eta" id="trendEta">
              {withEta ? "· likely around " + fmtDay(data!.etaDate!, yr(data!.etaDate)) : ""}
            </span>
          </p>
          <p className="trend-range" id="trendRange">
            {withEta && data!.soonDate !== null && data!.lateDate !== null
              ? "Somewhere between " +
                fmtDay(data!.soonDate, yr(data!.soonDate)) +
                " and " +
                fmtDay(data!.lateDate, yr(data!.lateDate)) +
                " at this pace, counting school days"
              : ""}
          </p>
        </div>
      </div>
      <div className="trend-ctl">
        <div className="trend-ranges" id="trendRanges" role="group" aria-label="Chart range">
          {RANGES.map((r) => (
            <button
              key={r.days}
              type="button"
              className="chip"
              aria-pressed={r.days === span}
              onClick={() => pick(r.days)}
            >
              {r.label}
            </button>
          ))}
        </div>
        <p className="trend-span" id="trendSpan">
          {spanLine}
        </p>
      </div>
      <div
        className="trend-chart"
        id="trendChart"
        role="img"
        ref={host}
        aria-label={canDraw ? chartLabel(m!) : undefined}
      >
        {empty && <p className="trend-empty">{empty}</p>}
        {canDraw && (
          <TrendSvg
            key={req!.n}
            m={m!}
            W={req!.W}
            H={req!.H}
            animate={req!.animate}
            intro={req!.intro}
            onDrawn={onDrawn}
          />
        )}
      </div>
      <div className="trend-legend" aria-hidden="true">
        <span>
          <i className="lg-so-far"></i>So far
        </span>
        {SHOW_PACE && (
          <span className="pace-only">
            <i className="lg-proj"></i>Projected
          </span>
        )}
        {SHOW_PACE && (
          <span className="pace-only">
            <i className="lg-band"></i>Likely range
          </span>
        )}
        <span>
          <i className="lg-goal"></i>Milestone
        </span>
      </div>
    </section>
  );
}
