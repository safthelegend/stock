"use client";

import { memo, useEffect, useId, useRef } from "react";
import { lastPassed } from "./logData";
import { SHOW_PACE, fmtDay, fmtLbs, otherYear, smooth, type TrendModel } from "./trendModel";

/* One drawing of the progress chart at a measured size. Rendered as JSX;
   the intro (the line drawing itself in, the milestone moment) and the hover
   readout are run on refs, so a frame never re-renders React. A new drawing
   is a new instance (the parent keys it). */

const ease = (p: number) => 1 - Math.pow(1 - p, 3);
const easeIO = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const f1 = (v: number) => v.toFixed(1);

export function chartLabel(m: TrendModel): string {
  return (
    "Chart" +
    (m.span
      ? " of the last " + m.span + " days, " + fmtLbs(m.total - m.start) + " pounds added"
      : "") +
    ": " +
    fmtLbs(m.total) +
    " pounds of food waste eliminated so far" +
    (SHOW_PACE && m.eta !== null && m.etaDate !== null
      ? ". At our current pace we would reach " +
        fmtLbs(m.goal) +
        " pounds around " +
        fmtDay(m.etaDate, true) +
        "."
      : ".")
  );
}

function TrendSvg({
  m,
  W,
  H,
  animate,
  intro,
  onDrawn,
}: {
  m: TrendModel;
  W: number;
  H: number;
  animate: boolean;
  intro: boolean;
  onDrawn: () => void;
}) {
  const id = "tr" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const svgRef = useRef<SVGSVGElement>(null);
  const rectARef = useRef<SVGRectElement>(null);
  const rectPRef = useRef<SVGRectElement>(null);
  const goalGRef = useRef<SVGGElement>(null);
  const goalTextRef = useRef<SVGTextElement>(null);
  const labelsRef = useRef<SVGGElement>(null);
  const nowGRef = useRef<SVGGElement>(null);
  const etaGRef = useRef<SVGGElement>(null);
  const hitGRef = useRef<SVGGElement>(null);
  const badgeRef = useRef<SVGGElement>(null);
  const hoverRef = useRef<SVGGElement>(null);
  const hlRef = useRef<SVGLineElement>(null);
  const hcRef = useRef<SVGCircleElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);

  const padL = 8,
    padR = 8,
    padT = 28,
    padB = 28;
  const x0 = 0,
    y0 = m.start; // a range starts from where the total stood then
  let end = !SHOW_PACE
    ? m.now + Math.max(0.5, m.now * 0.04)
    : m.eta !== null
      ? Math.max(m.eta, m.now + 1)
      : m.now + 3;
  // The projection gets at most three times the room the history has, so
  // what has actually happened stays readable.
  const room = m.now + Math.max(3, 3 * m.now);
  const clipped = end > room;
  if (clipped) end = room;
  const x1 = end + (end - x0) * 0.05,
    yMax = m.goal + (m.goal - y0) * 0.12;
  const X = (d: number) => padL + ((d - x0) / (x1 - x0)) * (W - padL - padR);
  const Y = (v: number) => padT + (1 - (v - y0) / (yMax - y0)) * (H - padT - padB);
  const base = Y(y0),
    nx = X(m.now),
    ny = Y(m.total),
    gy = Y(m.goal);

  // Projection: the likely range, then our pace, from the latest delivery on.
  let band = "",
    projLine = "";
  if (SHOW_PACE && m.rate > 0) {
    const vAt = (rate: number, d: number) => Math.min(m.goal, m.total + rate * (d - m.now));
    const hi: string[] = [],
      lo: string[] = [];
    for (let i = 0; i <= 32; i++) {
      const d = m.now + ((end - m.now) * i) / 32;
      hi.push(f1(X(d)) + "," + f1(Y(vAt(m.rate * 1.3, d))));
      lo.unshift(f1(X(d)) + "," + f1(Y(vAt(m.rate * 0.7, d))));
    }
    band = "M" + hi.join("L") + "L" + lo.join("L") + "Z";
    projLine = "M" + f1(nx) + "," + f1(ny) + "L" + f1(X(end)) + "," + f1(Y(vAt(m.rate, end)));
  }

  // What has happened: the smooth running total, softly filled below.
  const P = m.pts.map((p): [number, number] => [X(p.d), Y(p.v)]);
  const line = smooth(P);
  const area =
    line + "L" + f1(P[P.length - 1][0]) + "," + f1(base) + "L" + f1(P[0][0]) + "," + f1(base) + "Z";

  /* The milestone already passed (the biggest one at or below the total) and
     where the line crossed it. It keeps a small check on the line. The first
     time the chart plays, crossing it is a little moment: the check pops, a
     "reached" tag shows, the goal line flashes, then it glides up to the
     next milestone. */
  const passed = lastPassed(m.total);
  let hitX: number | null = null,
    hitY = 0;
  if (passed && y0 < passed) {
    // only when the crossing is in view
    for (let k = 1; k < m.pts.length; k++) {
      if (m.pts[k].v >= passed) {
        const pa = m.pts[k - 1],
          pb = m.pts[k],
          f = (passed - pa.v) / (pb.v - pa.v || 1);
        hitX = X(pa.d + (pb.d - pa.d) * f);
        hitY = Y(passed);
        break;
      }
    }
  }
  const tagText = passed ? fmtLbs(passed) + " lbs reached" : "";
  const bw = tagText.length * 6.6 + 24;
  const bx = hitX === null ? 0 : Math.min(Math.max(hitX - bw / 2, padL), W - padR - bw),
    by = Math.max(2, hitY - 40);
  const showEta = SHOW_PACE && m.eta !== null && m.etaDate !== null && !clipped;
  const celebrate = animate && hitX !== null;

  // Dates along the bottom: the first delivery, the latest, and the milestone.
  const ly = H - 6,
    placed: [number, number][] = [];
  const dateLabels: { x: number; text: string; cls: string; anchor: "start" | "end" | "middle" }[] =
    [];
  const label = (x: number, text: string, cls?: string) => {
    const anchor = x < 40 ? "start" : x > W - 40 ? "end" : "middle";
    const w = text.length * 7;
    const left = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2;
    if (placed.some((b) => left < b[1] + 12 && left + w > b[0] - 12)) return;
    placed.push([left, left + w]);
    dateLabels.push({ x, text, cls: "tr-label" + (cls ? " " + cls : ""), anchor });
  };
  label(nx, fmtDay(m.lastDate));
  if (showEta) label(X(m.eta!), fmtDay(m.etaDate!, otherYear(m.etaDate!)), "eta");
  if (m.now > 1 && m.firstDate !== null) label(X(1), fmtDay(m.firstDate));

  const real = m.pts.filter((p) => p.real);
  const on = animate ? "" : " is-on";

  /* The intro. With a milestone passed: the line draws up to it, the goal
     line waiting there; the check pops, the tag shows and the goal line
     flashes; the goal line glides up to the next milestone; the line carries
     on to today; then the projection runs out to the new milestone. Without
     one: the line draws, then the projection. */
  useEffect(() => {
    if (!animate) {
      onDrawn();
      return;
    }
    const rectA = rectARef.current!,
      rectP = rectPRef.current!,
      goalG = goalGRef.current!,
      goalText = goalTextRef.current!;
    const labels = labelsRef.current!,
      nowG = nowGRef.current!,
      etaG = etaGRef.current,
      hitG = hitGRef.current,
      badge = badgeRef.current;
    const lineEnd = nx + 10,
      DRAW = 1500,
      HOLD = celebrate ? 1500 : 0,
      B = 1000;
    const A1 = celebrate
      ? Math.max(600, (DRAW * (hitX! - padL)) / Math.max(1, lineEnd - padL))
      : DRAW;
    const A2 = celebrate ? Math.max(450, DRAW - A1) : 0;
    const lineDone = A1 + HOLD + A2,
      total = lineDone + B;
    let hit = false,
      glided = false,
      raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const e = Math.max(0, now - t0); // the first frame's clock can read just before t0
      let w: number;
      if (!celebrate) w = lineEnd * ease(Math.min(e / A1, 1));
      else if (e < A1) w = padL + (hitX! - padL) * easeIO(e / A1);
      else if (e < A1 + HOLD) w = hitX!;
      else w = hitX! + (lineEnd - hitX!) * easeIO(Math.min((e - A1 - HOLD) / A2, 1));
      rectA.setAttribute("width", w.toFixed(1));
      rectP.setAttribute(
        "width",
        Math.max(0, (W - nx) * ease(Math.max(0, Math.min((e - lineDone + 100) / B, 1)))).toFixed(1),
      );
      if (e > 150) {
        goalG.classList.add("is-on");
        labels.classList.add("is-on");
      }
      if (celebrate && !hit && e >= A1) {
        hit = true;
        hitG?.classList.add("is-on", "is-burst");
        badge?.classList.add("is-on");
        goalG.classList.add("is-hit");
      }
      if (celebrate && !glided && e >= A1 + HOLD * 0.55) {
        glided = true;
        goalG.classList.remove("is-hit");
        goalG.classList.add("is-glide");
        goalG.style.transform = "translateY(0px)";
        goalText.textContent = fmtLbs(m.goal) + " lbs milestone";
      }
      if (celebrate && e > lineDone + 300) badge?.classList.remove("is-on");
      if (e > lineDone - 150) nowG.classList.add("is-on");
      if (e > total - 150 && etaG) etaG.classList.add("is-on");
      if (e < total + 300) raf = requestAnimationFrame(tick);
      else {
        rectA.setAttribute("width", String(W));
        if (badge) badge.style.display = "none";
        onDrawn();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // One drawing, one intro: this instance never changes its props.
  }, [W, animate, celebrate, hitX, m.goal, nx, onDrawn]);

  // Hover: the running total on any delivery day.
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current!,
      rc = svg.getBoundingClientRect(),
      x = ((e.clientX - rc.left) * W) / rc.width;
    const best = real.reduce((a, p) => (Math.abs(X(p.d) - x) < Math.abs(X(a.d) - x) ? p : a));
    const px = X(best.d),
      py = Y(best.v);
    const hl = hlRef.current!,
      hc = hcRef.current!,
      tip = tipRef.current!;
    hl.setAttribute("x1", String(px));
    hl.setAttribute("x2", String(px));
    hc.setAttribute("cx", String(px));
    hc.setAttribute("cy", String(py));
    hoverRef.current!.style.display = "";
    tip.textContent = fmtDay(best.date!) + " · " + fmtLbs(best.v) + " lbs";
    tip.style.left = (px / W) * 100 + "%";
    tip.style.top = (py / H) * 100 + "%";
    tip.classList.add("is-on");
  };
  const leave = () => {
    hoverRef.current!.style.display = "none";
    tipRef.current!.classList.remove("is-on");
  };

  return (
    <>
      <svg
        ref={svgRef}
        viewBox={"0 0 " + W + " " + H}
        aria-hidden="true"
        className={intro ? "tr-in" : undefined}
        onPointerMove={move}
        onPointerLeave={leave}
      >
        <defs>
          <linearGradient id={id + "g"} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: "var(--brand)", stopOpacity: 0.26 }} />
            <stop offset="1" style={{ stopColor: "var(--brand)", stopOpacity: 0 }} />
          </linearGradient>
          <clipPath id={id + "a"}>
            <rect ref={rectARef} x="0" y="0" width={animate ? 0 : W} height={H} />
          </clipPath>
          <clipPath id={id + "p"}>
            <rect
              ref={rectPRef}
              x={nx}
              y="0"
              width={animate ? 0 : Math.max(0, W - nx)}
              height={H}
            />
          </clipPath>
        </defs>
        <line
          className="tr-grid"
          x1={padL}
          x2={W - padR}
          y1={Y((y0 + m.goal) / 2)}
          y2={Y((y0 + m.goal) / 2)}
        />
        <line className="tr-base" x1={padL} x2={W - padR} y1={base} y2={base} />
        <g
          ref={goalGRef}
          className={"tr-fade" + on}
          style={celebrate ? { transform: "translateY(" + f1(hitY - gy) + "px)" } : undefined}
        >
          <line className="tr-goal" x1={padL} x2={W - padR} y1={gy} y2={gy} />
          <text ref={goalTextRef} className="tr-label goal" x={padL} y={gy - 9}>
            {fmtLbs(celebrate ? passed! : m.goal) + " lbs milestone"}
          </text>
        </g>
        <g clipPath={"url(#" + id + "p)"}>
          {band && <path className="tr-band" d={band} />}
          {projLine && <path className="tr-proj" d={projLine} />}
        </g>
        <g clipPath={"url(#" + id + "a)"}>
          <path className="tr-area" fill={"url(#" + id + "g)"} d={area} />
          <path className="tr-line" d={line} />
        </g>
        {hitX !== null && (
          <g ref={hitGRef} className={"tr-hit tr-pop" + on}>
            <circle className="tr-burst" cx={hitX} cy={hitY} r="7" />
            <circle className="tr-hit-dot" cx={hitX} cy={hitY} r="7.5" />
            <path
              className="tr-hit-tick"
              d={"M" + f1(hitX - 3.3) + "," + f1(hitY) + " l2.3,2.4 l4.3,-4.8"}
            />
          </g>
        )}
        {celebrate && (
          <g ref={badgeRef} className="tr-badge">
            <rect x={f1(bx)} y={f1(by)} width={f1(bw)} height="22" rx="11" />
            <text x={f1(bx + bw / 2)} y={f1(by + 15)} textAnchor="middle">
              {tagText}
            </text>
          </g>
        )}
        <g ref={nowGRef} className={"tr-pop" + on}>
          <circle className="tr-now-ring" cx={nx} cy={ny} r="6" />
          <circle className="tr-now-dot" cx={nx} cy={ny} r="6" />
        </g>
        {showEta && (
          <g ref={etaGRef} className={"tr-pop" + on}>
            <circle className="tr-eta-dot" cx={X(m.eta!)} cy={gy} r="6" />
          </g>
        )}
        <g ref={labelsRef} className={"tr-fade" + on}>
          {dateLabels.map((l, i) => (
            <text key={i} className={l.cls} x={l.x} y={ly} textAnchor={l.anchor}>
              {l.text}
            </text>
          ))}
          {/* A range doesn't start from zero, so say where its floor is. */}
          {y0 > 0 && (
            <text className="tr-label" x={W - padR} y={base - 8} textAnchor="end">
              {fmtLbs(y0) + " lbs"}
            </text>
          )}
        </g>
        <g ref={hoverRef} className="tr-hover" style={{ display: "none" }}>
          <line ref={hlRef} y1={padT} y2={base} />
          <circle ref={hcRef} r="5" />
        </g>
      </svg>
      <div ref={tipRef} className="tr-tip"></div>
    </>
  );
}

export default memo(TrendSvg);
