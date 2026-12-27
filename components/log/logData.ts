import { addedPhoto } from "@/lib/data/addedPhotos";
import type { PublicLogRow } from "@/lib/publicLog";

/* The delivery log's rows and the small helpers the page shares (the old
   log.html inline script). SSR-safe: nothing here touches the DOM.

   Rows come from Firestore's publicLog collection: a trimmed copy of each
   delivery that holds only { date, weightLbs, foods, status, school, region,
   site, photo }. school is the school the food came from and site the fridge
   it went to; photo says it has a public photo (publicPhotos/{id}), photos
   how many when more than one. temps is the box's temperature log, only when
   an admin has published it. Older rows may not have them yet. */

export type LogStatus = "accepted" | "pending";

export interface LogRow extends PublicLogRow {
  date: string;
  weightLbs: number;
  foods: number;
  status: LogStatus;
  school?: string;
  site?: string;
  photo?: boolean;
  photos?: number;
  temps?: unknown;
}

export const STATUS: Record<LogStatus, string> = {
  accepted: "Verified",
  pending: "Awaiting review",
};
export const FILTERS: { key: LogStatus; label: string; title: string }[] = [
  { key: "accepted", label: "Verified", title: "Verified deliveries" },
  { key: "pending", label: "Awaiting review", title: "Awaiting review" },
];

/** Only well-formed rows are shown, so a bad entry can't break the table. A photo
    added after the delivery was saved counts as its photo. */
export function wellFormed(rows: PublicLogRow[]): LogRow[] {
  const good = rows.filter(
    (r): r is LogRow =>
      typeof r.date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(r.date) &&
      Number.isFinite(r.weightLbs) &&
      Number(r.weightLbs) > 0 &&
      Number(r.weightLbs) <= 500 &&
      Number.isInteger(r.foods) &&
      Number(r.foods) >= 0 &&
      Number(r.foods) <= 50 &&
      !Number.isNaN(Date.parse(r.date + "T00:00:00Z")) &&
      new Date(r.date + "T00:00:00Z").toISOString().slice(0, 10) === r.date &&
      (r.status === "accepted" || r.status === "pending"),
  );
  return good.map((r) => (!r.photo && addedPhoto(r.id) ? { ...r, photo: true } : r));
}

function localDate(iso: string): Date {
  const p = iso.split("-").map(Number);
  return new Date(p[0], p[1] - 1, p[2]);
}
/** "Thursday, October 16, 2026" */
export function longDay(iso: string): string {
  return localDate(iso).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}
/** "Oct 16, 2026" */
export function shortDay(iso: string): string {
  return localDate(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
/** "12.5 lbs" */
export function lbs(n: number): string {
  return (Math.round(n * 10) / 10).toLocaleString("en-US") + " lbs";
}

/* ---------- milestones ----------
   In pounds. "Next milestone" is always the first one above the current
   total, never one already passed: 50, 100, 250 and 500 at first, then every
   1,000, so the next one is never far off. */
const MILESTONES = [50, 100, 250, 500];
function milestone(i: number): number {
  if (i < MILESTONES.length) return MILESTONES[i];
  return 1000 * (i - MILESTONES.length + 1);
}
export function nextGoal(total: number): number {
  for (let i = 0; ; i++) if (milestone(i) > total) return milestone(i);
}
export function lastPassed(total: number): number | null {
  let p: number | null = null;
  for (let i = 0; milestone(i) <= total; i++) p = milestone(i);
  return p;
}

/** The latest verified delivery. The log holds dates, not times, so of
    several on the same day the ones with a photo come first. */
export function latestDelivery(rows: LogRow[]): LogRow | undefined {
  return rows
    .filter((r) => r.status === "accepted")
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        Number(!!b.photo) - Number(!!a.photo) ||
        String(a.school || "~").localeCompare(String(b.school || "~")) ||
        a.id.localeCompare(b.id),
    )[0];
}

/** Total of verified pounds, to one decimal. */
export function verifiedTotal(rows: LogRow[]): number {
  return (
    Math.round(
      rows.filter((r) => r.status === "accepted").reduce((t, r) => t + r.weightLbs, 0) * 10,
    ) / 10
  );
}
