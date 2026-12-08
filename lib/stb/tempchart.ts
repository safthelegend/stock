import type { TempReading } from "@/lib/publicLog";

export type { TempReading };

export const SAFE_MAX_F = 41;

export const toF = (c: number) => (c * 9) / 5 + 32;
export const fmtF = (f: number) => Math.round(f * 10) / 10 + "°F";
export const fmtClock = (ms: number) =>
  new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

/** Only well-formed readings, oldest first. */
export function clean(temps: unknown): TempReading[] {
  return (Array.isArray(temps) ? temps : [])
    .filter(
      (r): r is TempReading =>
        !!r && Number.isFinite((r as TempReading).t) && Number.isFinite((r as TempReading).c),
    )
    .slice()
    .sort((a, b) => a.t - b.t);
}

export interface TempSummary {
  count: number;
  start: number;
  end: number;
  minF: number;
  maxF: number;
  over: number;
}
export function summary(temps: unknown): TempSummary | null {
  const rows = clean(temps);
  if (!rows.length) return null;
  const f = rows.map((r) => toF(r.c));
  return {
    count: rows.length,
    start: rows[0].t,
    end: rows[rows.length - 1].t,
    minF: Math.min(...f),
    maxF: Math.max(...f),
    over: f.filter((x) => x > SAFE_MAX_F).length,
  };
}

/** "38 readings · 1:42 PM – 2:51 PM · 36.1°F to 39.4°F" */
export function describe(temps: unknown): string {
  const s = summary(temps);
  if (!s) return "";
  const span = s.count > 1 ? fmtClock(s.start) + " – " + fmtClock(s.end) : fmtClock(s.start);
  return (
    s.count +
    (s.count === 1 ? " reading" : " readings") +
    " · " +
    span +
    " · " +
    (s.count > 1 ? fmtF(s.minF) + " to " + fmtF(s.maxF) : fmtF(s.maxF))
  );
}

export const LABEL_STYLE =
  "fill:var(--text-secondary);font:600 12px 'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-variant-numeric:tabular-nums";

export interface ChartText {
  x: number;
  y: number;
  text: string;
  anchor: "start" | "end";
}
export interface ChartModel {
  W: number;
  H: number;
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
  const rows = clean(rowsIn),
    s = summary(rows);
  if (!s) return null;
  const H = W < 420 ? 150 : 180,
    L = 40,
    R = 14,
    T = 12,
    B = 28;
  const lo = Math.floor(Math.min(s.minF, 33)),
    hi = Math.ceil(Math.max(s.maxF, 45));
  const t0 = s.start,
    t1 = Math.max(s.end, s.start + 60000);
  const x = (t: number) => L + ((t - t0) / (t1 - t0)) * (W - L - R);
  const y = (f: number) => T + ((hi - f) / (hi - lo)) * (H - T - B);
  const labels: ChartText[] = [];
  const grid = [lo, hi].map((f) => {
    labels.push({ x: L - 6, y: y(f) + 4, text: f + "°", anchor: "end" });
    return { y: y(f), x1: L, x2: W - R };
  });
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
    W,
    H,
    ariaLabel:
      "Temperature log: " +
      describe(rows) +
      (s.over
        ? ". " + s.over + " above " + SAFE_MAX_F + "°F."
        : ". All at or below " + SAFE_MAX_F + "°F."),
    grid,
    safe: { y: y(SAFE_MAX_F), x1: L, x2: W - R },
    labels,
    path: pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" "),
    dots,
  };
}

/* ---------------- imperative (old STBTemp.chart) ---------------- */
