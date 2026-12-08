import { nextGoal, type LogRow } from "./logData";

/* The progress chart's numbers (the old log.html trend model). Pure; the
   only clock read is "today", so call it in the browser. */

/** Our pace (pounds per delivery day), the projection drawn from it and the
    dates it predicts are hidden for now; the page shows the deliveries and
    the total instead. Set this to true to bring all of them back. */
export const SHOW_PACE = false;

export const DAY = 864e5;
export function dayNum(iso: string) {
  const p = iso.split("-").map(Number);
  return Math.round(Date.UTC(p[0], p[1] - 1, p[2]) / DAY);
}
export function todayNum() {
  const d = new Date();
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
}
export function fmtDay(n: number, year?: boolean) {
  return new Date(n * DAY).toLocaleDateString(
    "en-US",
    year
      ? { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }
      : { month: "short", day: "numeric", timeZone: "UTC" },
  );
}
export function fmtLbs(v: number) {
  return (Math.round(v * 10) / 10).toLocaleString("en-US");
}
export const otherYear = (day: number) =>
  new Date(day * DAY).getUTCFullYear() !== new Date().getFullYear();

/** How far back the chart goes, in calendar days counting today (0 is all
    time). The choice is remembered on this device. */
export const RANGES = [
  { days: 7, label: "7 days" },
  { days: 28, label: "28 days" },
  { days: 90, label: "90 days" },
  { days: 0, label: "All time" },
];
export const RANGE_KEY = "stb-trend-range";

export interface TrendPoint {
  d: number;
  v: number;
  date?: number;
  real?: boolean;
}
export interface TrendModel {
  pts: TrendPoint[];
  count: number;
  total: number;
  start: number;
  span: number;
  now: number;
  rate: number;
  goal: number;
  recent: number;
  eta: number | null;
  etaDate: number | null;
  soonDate: number | null;
  lateDate: number | null;
  lastDate: number;
  firstDate: number | null;
  since: number;
}

/* The x axis counts delivery days, not calendar days: every day with a
   verified delivery gets one evenly spaced slot, so weekends and other days
   off take no room and the line doesn't sit flat across them. Slot 0 is the
   start, at zero. Each point keeps its real date for labels. The projection
   works in the same slots, then turns them back into dates by counting
   school days (Monday to Friday).
   With a range picked, slot 0 is where the running total stood when the
   range began, and only the delivery days inside it get slots. The pace,
   milestone and dates always come from the whole log. */
export function model(list: LogRow[], span: number): TrendModel | null {
  const byDay: Record<number, number> = {};
  let count = 0;
  list.forEach((r) => {
    if (r.status !== "accepted") return;
    count++;
    const d = dayNum(r.date);
    byDay[d] = (byDay[d] || 0) + r.weightLbs;
  });
  const days = Object.keys(byDay)
    .map(Number)
    .sort((a, b) => a - b);
  if (!days.length) return null;
  const cum: number[] = [];
  let sum = 0;
  days.forEach((day) => {
    sum += byDay[day];
    cum.push(Math.round(sum * 10) / 10);
  });
  const n = days.length,
    total = cum[n - 1],
    last = days[n - 1];

  const from = span ? todayNum() - span + 1 : -Infinity;
  let first = 0;
  while (first < n && days[first] < from) first++;
  const start = first ? cum[first - 1] : 0,
    shownN = n - first;
  const pts: TrendPoint[] = [{ d: 0, v: start }];
  for (let i = first; i < n; i++)
    pts.push({ d: i - first + 1, date: days[i], v: cum[i], real: true });

  // Pace: average pounds per delivery day, over the last ten of them.
  const recent = days.slice(-10);
  const rate = recent.reduce((t, day) => t + byDay[day], 0) / recent.length;
  // The goal is always the next milestone we haven't reached, however close.
  const goal = nextGoal(total);
  // Delivery days still needed, rounded up: "likely around" errs late.
  const need = (r: number) => (r > 0 ? Math.ceil((goal - total) / r) : null);

  /* How often a school day is a delivery day so far, from the first
     delivery to today, so the dates don't assume a delivery every day. */
  const isSchoolDay = (day: number) => {
    const w = new Date(day * DAY).getUTCDay();
    return w !== 0 && w !== 6;
  };
  const now = Math.max(todayNum(), last);
  let schoolDays = 0;
  for (let d = days[0]; d <= now; d++) if (isSchoolDay(d)) schoolDays++;
  const often = Math.min(1, n / Math.max(1, schoolDays));
  const dateAfter = (k: number | null) => {
    if (k === null) return null;
    let left = Math.ceil(k / often),
      day = now;
    while (left > 0) {
      day++;
      if (isSchoolDay(day)) left--;
    }
    return day;
  };
  const nk = need(rate),
    soonK = need(rate * 1.3),
    lateK = need(rate * 0.7);
  return {
    pts,
    count,
    total,
    start,
    span,
    now: shownN,
    rate,
    goal,
    recent: recent.length,
    eta: nk === null ? null : shownN + nk,
    etaDate: dateAfter(nk),
    soonDate: dateAfter(soonK),
    lateDate: dateAfter(lateK),
    lastDate: last,
    firstDate: shownN ? days[first] : null,
    since: days[0],
  };
}

/** What makes a redraw necessary. */
export function modelKey(m: TrendModel | null, span: number): string {
  return m ? [m.total, m.pts.length, m.etaDate, todayNum(), span].join("|") : "none";
}

/* A smooth curve through the points that never overshoots them (the same
   monotone curve d3 calls curveMonotoneX), so a running total never appears
   to dip. */
export function smooth(P: [number, number][]): string {
  const n = P.length;
  if (n < 3) return "M" + P.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join("L");
  const t: number[] = [];
  const sgn = (v: number) => (v < 0 ? -1 : 1);
  for (let i = 1; i < n - 1; i++) {
    const h0 = P[i][0] - P[i - 1][0],
      h1 = P[i + 1][0] - P[i][0];
    const s0 = (P[i][1] - P[i - 1][1]) / h0,
      s1 = (P[i + 1][1] - P[i][1]) / h1,
      q = (s0 * h1 + s1 * h0) / (h0 + h1);
    t[i] = (sgn(s0) + sgn(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(q)) || 0;
  }
  t[0] = ((3 * (P[1][1] - P[0][1])) / (P[1][0] - P[0][0]) - t[1]) / 2;
  t[n - 1] = ((3 * (P[n - 1][1] - P[n - 2][1])) / (P[n - 1][0] - P[n - 2][0]) - t[n - 2]) / 2;
  let d = "M" + P[0][0].toFixed(1) + "," + P[0][1].toFixed(1);
  for (let i = 0; i < n - 1; i++) {
    const h = (P[i + 1][0] - P[i][0]) / 3;
    d +=
      "C" +
      (P[i][0] + h).toFixed(1) +
      "," +
      (P[i][1] + h * t[i]).toFixed(1) +
      " " +
      (P[i + 1][0] - h).toFixed(1) +
      "," +
      (P[i + 1][1] - h * t[i + 1]).toFixed(1) +
      " " +
      P[i + 1][0].toFixed(1) +
      "," +
      P[i + 1][1].toFixed(1);
  }
  return d;
}
