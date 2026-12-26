"use client";

import { useHydrated } from "@/lib/hooks/useHydrated";
import { chartModel, clean, LABEL_STYLE, type TempReading } from "@/lib/stb/tempchart";
import { useEffect, useMemo, useRef, useState } from "react";

/* A temperature log as a line chart (tempchart.js STBTemp.chart):
   <TempChart readings={[{ t, c }, ...]} />  -> <div class="tchart"><svg role="img">
   Drawn at its real width (labels stay 12px), redrawn when that changes;
   before the first measurement (and on the server) a 600-wide version
   scales to fit. Dashed line at 41°F; warm readings are marked. */

function styleObj(css: string): React.CSSProperties {
  const o: Record<string, string> = {};
  css.split(";").forEach((d) => {
    const i = d.indexOf(":");
    if (i < 0) return;
    const k = d
      .slice(0, i)
      .trim()
      .replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
    o[k] = d.slice(i + 1).trim();
  });
  return o as React.CSSProperties;
}
const LABEL = styleObj(LABEL_STYLE);

export default function TempChart({
  readings,
  className = "tchart",
}: {
  readings: TempReading[] | unknown;
  className?: string;
}) {
  const rows = useMemo(() => clean(readings), [readings]);
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  // Times are formatted in the reader's time zone, so draw only in the browser.
  const mounted = useHydrated();
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      const nw = Math.round(el.clientWidth);
      if (nw) setW(nw);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const W = w || 600,
    fluid = !w;
  const m = mounted ? chartModel(rows, W) : null;
  const H = m ? m.H : W < 420 ? 150 : 180;
  return (
    <div ref={box} className={className} style={{ width: "100%", minWidth: 0 }}>
      <svg
        viewBox={"0 0 " + W + " " + H}
        role="img"
        width={fluid ? "100%" : W}
        aria-label={m?.ariaLabel}
        style={{ display: "block", overflow: "visible", maxWidth: "100%", height: "auto" }}
      >
        {m && (
          <>
            {m.grid.map((g, i) => (
              <g key={"g" + i}>
                <line
                  x1={g.x1}
                  x2={g.x2}
                  y1={g.y}
                  y2={g.y}
                  style={{ stroke: "var(--line)", strokeWidth: 1 }}
                />
                <text x={m.labels[i].x} y={m.labels[i].y} textAnchor="end" style={LABEL}>
                  {m.labels[i].text}
                </text>
              </g>
            ))}
            <line
              x1={m.safe.x1}
              x2={m.safe.x2}
              y1={m.safe.y}
              y2={m.safe.y}
              style={{ stroke: "var(--accent-text)", strokeWidth: 1.5, strokeDasharray: "5 4" }}
            />
            {m.labels.slice(2).map((t, i) => (
              <text key={"t" + i} x={t.x} y={t.y} textAnchor={t.anchor} style={LABEL}>
                {t.text}
              </text>
            ))}
            <path
              d={m.path}
              style={{
                fill: "none",
                stroke: "var(--brand)",
                strokeWidth: 2.5,
                strokeLinejoin: "round",
                strokeLinecap: "round",
              }}
            />
            {m.dots.map((d, i) => (
              <circle
                key={"d" + i}
                cx={d.cx}
                cy={d.cy}
                r={d.warm ? 4 : 3}
                style={
                  d.warm
                    ? { fill: "var(--accent-text)" }
                    : { fill: "var(--surface)", stroke: "var(--brand)", strokeWidth: 2 }
                }
              />
            ))}
          </>
        )}
      </svg>
    </div>
  );
}
