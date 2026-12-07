/* ============================================================================
   Temperature log chart (port of assets/tempchart.js, window.STBTemp).
   Used by the public delivery log and the member portal.

   A temperature log is a list of { t, c }: t in ms, c in °C as the box
   sensor measured it. Shown in °F because the food-safety rule is in °F:
   cold food stays at 41°F or colder.

   Pure helpers + chartModel() (geometry) here; <TempChart readings> in
   components/site/TempChart.tsx renders it. createChartElement() keeps the
   old imperative API (returns a self-resizing <div class="tchart">).
   ============================================================================ */
import type { TempReading } from "@/lib/publicLog";
export type { TempReading };

export const SAFE_MAX_F = 41;
const SVGNS = "http://www.w3.org/2000/svg";

export const toF = (c: number) => c * 9 / 5 + 32;
export const fmtF = (f: number) => Math.round(f * 10) / 10 + "°F";
export const fmtClock = (ms: number) => new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

/** Only well-formed readings, oldest first. */
export function clean(temps: unknown): TempReading[] {
  return (Array.isArray(temps) ? temps : [])
    .filter((r): r is TempReading => !!r && Number.isFinite((r as TempReading).t) && Number.isFinite((r as TempReading).c))
    .slice().sort((a, b) => a.t - b.t);
}

export interface TempSummary { count: number; start: number; end: number; minF: number; maxF: number; over: number }
export function summary(temps: unknown): TempSummary | null {
  const rows = clean(temps);
  if (!rows.length) return null;
  const f = rows.map((r) => toF(r.c));
  return {
    count: rows.length, start: rows[0].t, end: rows[rows.length - 1].t,
    minF: Math.min(...f), maxF: Math.max(...f), over: f.filter((x) => x > SAFE_MAX_F).length,
  };
}

/** "38 readings · 1:42 PM – 2:51 PM · 36.1°F to 39.4°F" */
export function describe(temps: unknown): string {
  const s = summary(temps);
  if (!s) return "";
  const span = s.count > 1 ? fmtClock(s.start) + " – " + fmtClock(s.end) : fmtClock(s.start);
  return s.count + (s.count === 1 ? " reading" : " readings") + " · " + span + " · " +
    (s.count > 1 ? fmtF(s.minF) + " to " + fmtF(s.maxF) : fmtF(s.maxF));
}

export const LABEL_STYLE =
  "fill:var(--text-secondary);font:600 12px 'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-variant-numeric:tabular-nums";

export interface ChartText { x: number; y: number; text: string; anchor: "start" | "end" }
export interface ChartModel {
  W: number; H: number;
  ariaLabel: string;
  /** horizontal grid lines (bottom, top) */
  grid: { y: number; x1: number; x2: number }[];
  /** the dashed 41°F line */
  safe: { y: number; x1: number; x2: number };
  labels: ChartText[];
  path: string;
  dots: { cx: number; cy: number; warm: boolean }[];
}

/** The chart's geometry at width W (null for no readings). */
export function chartModel(rowsIn: unknown, W: number): ChartModel | null {
  const rows = clean(rowsIn), s = summary(rows);
  if (!s) return null;
  const H = W < 420 ? 150 : 180, L = 40, R = 14, T = 12, B = 28;
  const lo = Math.floor(Math.min(s.minF, 33)), hi = Math.ceil(Math.max(s.maxF, 45));
  const t0 = s.start, t1 = Math.max(s.end, s.start + 60000);
  const x = (t: number) => L + (t - t0) / (t1 - t0) * (W - L - R);
  const y = (f: number) => T + (hi - f) / (hi - lo) * (H - T - B);
  const labels: ChartText[] = [];
  const grid = [lo, hi].map((f) => { labels.push({ x: L - 6, y: y(f) + 4, text: f + "°", anchor: "end" }); return { y: y(f), x1: L, x2: W - R }; });
  labels.push({ x: L - 6, y: y(SAFE_MAX_F) + 4, text: SAFE_MAX_F + "°", anchor: "end" });
  labels.push({ x: L, y: H - 8, text: fmtClock(s.start), anchor: "start" });
  if (s.count > 1) labels.push({ x: W - R, y: H - 8, text: fmtClock(s.end), anchor: "end" });
  const pts = rows.map((r) => [x(r.t), y(toF(r.c))]);
  const dots: ChartModel["dots"] = [];
  rows.forEach((r, i) => {
    const warm = toF(r.c) > SAFE_MAX_F;
    if (!warm && rows.length > W / 20) return;
    dots.push({ cx: pts[i][0], cy: pts[i][1], warm });
  });
  return {
    W, H,
    ariaLabel: "Temperature log: " + describe(rows) +
      (s.over ? ". " + s.over + " above " + SAFE_MAX_F + "°F." : ". All at or below " + SAFE_MAX_F + "°F."),
    grid, safe: { y: y(SAFE_MAX_F), x1: L, x2: W - R }, labels,
    path: pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" "),
    dots,
  };
}

/* ---------------- imperative (old STBTemp.chart) ---------------- */
function el(tag: string, attrs: Record<string, string | number>, text?: string) {
  const n = document.createElementNS(SVGNS, tag);
  Object.keys(attrs).forEach((k) => n.setAttribute(k, String(attrs[k])));
  if (text !== undefined) n.textContent = text;
  return n;
}
export function drawChart(rows: unknown, W: number, fluid?: boolean): SVGSVGElement {
  const m = chartModel(rows, W);
  const H = m ? m.H : W < 420 ? 150 : 180;
  const root = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img",
    width: fluid ? "100%" : W, style: "display:block;overflow:visible;max-width:100%;height:auto" }) as SVGSVGElement;
  if (!m) return root;
  root.setAttribute("aria-label", m.ariaLabel);
  const lab = (t: ChartText) => root.appendChild(el("text", { x: t.x, y: t.y, "text-anchor": t.anchor, style: LABEL_STYLE }, t.text));
  m.grid.forEach((g, i) => {
    root.appendChild(el("line", { x1: g.x1, x2: g.x2, y1: g.y, y2: g.y, style: "stroke:var(--line);stroke-width:1" }));
    lab(m.labels[i]);
  });
  root.appendChild(el("line", { x1: m.safe.x1, x2: m.safe.x2, y1: m.safe.y, y2: m.safe.y, style: "stroke:var(--accent);stroke-width:1.5;stroke-dasharray:5 4" }));
  m.labels.slice(2).forEach(lab);
  root.appendChild(el("path", { d: m.path, style: "fill:none;stroke:var(--brand);stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round" }));
  m.dots.forEach((d) => root.appendChild(el("circle", { cx: d.cx, cy: d.cy, r: d.warm ? 4 : 3,
    style: d.warm ? "fill:var(--accent)" : "fill:var(--surface);stroke:var(--brand);stroke-width:2" })));
  return root;
}
/** A <div class="tchart"> that redraws at its own width. Call .dispose() when removing it. */
export function createChartElement(temps: unknown): HTMLDivElement & { dispose(): void } {
  const rows = clean(temps);
  const box = document.createElement("div") as HTMLDivElement & { dispose(): void };
  box.className = "tchart";
  box.style.cssText = "width:100%;min-width:0";
  box.appendChild(drawChart(rows, 600, true));
  let drawnAt = 0;
  const paint = () => {
    const w = Math.round(box.clientWidth);
    if (!w || w === drawnAt) return;
    drawnAt = w;
    box.replaceChildren(drawChart(rows, w));
  };
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(paint) : null;
  ro?.observe(box);
  box.dispose = () => ro?.disconnect();
  return box;
}
