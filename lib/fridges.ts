import { DROPOFFS, findDropoff, type Dropoff } from "@/lib/data/dropoffs";

/* When each fridge was last stocked, worked out from the public delivery log.
   The log holds dates, not times, on purpose: see the privacy page. */

export interface LoggedDelivery {
  date: string;
  status: string;
  weightLbs: number;
  site?: string;
}
export interface FridgeStatus {
  place: Dropoff;
  /** YYYY-MM-DD of the latest verified delivery; null until the log loads */
  last: string | null;
  /** pounds delivered that day */
  lastLbs: number;
  deliveries: number;
}

/** Every fridge with a verified delivery, the most recently stocked first.
    Before the log loads (null), the ones known to have had one. */
export function stockedFridges(rows: LoggedDelivery[] | null): FridgeStatus[] {
  if (!rows)
    return DROPOFFS.filter((d) => d.stocked).map((place) => ({
      place,
      last: null,
      lastLbs: 0,
      deliveries: 0,
    }));
  const seen = new Map<string, FridgeStatus & { last: string }>();
  rows.forEach((r) => {
    const place = r.status === "accepted" ? findDropoff(r.site) : null;
    if (!place) return;
    const f = seen.get(place.slug);
    if (!f) {
      seen.set(place.slug, { place, last: r.date, lastLbs: r.weightLbs, deliveries: 1 });
      return;
    }
    f.deliveries++;
    if (r.date > f.last) {
      f.last = r.date;
      f.lastLbs = r.weightLbs;
    } else if (r.date === f.last) f.lastLbs += r.weightLbs;
  });
  return [...seen.values()].sort(
    (a, b) => b.last.localeCompare(a.last) || a.place.title.localeCompare(b.place.title),
  );
}

/** Whole days between a delivery's date and today, on the visitor's calendar. */
export function daysSince(iso: string, now = new Date()): number {
  const [y, m, d] = iso.split("-").map(Number);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.round((today - Date.UTC(y, m - 1, d)) / 864e5));
}
export function agoLabel(days: number): string {
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return days + " days ago";
  if (days < 60) return Math.floor(days / 7) + " weeks ago";
  return Math.floor(days / 30) + " months ago";
}
export type Freshness = "fresh" | "recent" | "older";
export function freshness(days: number): Freshness {
  return days <= 3 ? "fresh" : days <= 14 ? "recent" : "older";
}

export function milesBetween(
  a: { lat: number; lon: number },
  b: { lat: number; lon: number },
): number {
  const rad = Math.PI / 180,
    x = (a.lon - b.lon) * rad * Math.cos(((a.lat + b.lat) / 2) * rad),
    y = (a.lat - b.lat) * rad;
  return Math.hypot(x, y) * 3958.8;
}

/** Google Maps public transit directions, from where the visitor is unless
    `from` says otherwise. It has live arrival times; we don't. */
export function mapsUrl(to: string, from?: string): string {
  const q = new URLSearchParams({ api: "1", destination: to, travelmode: "transit" });
  if (from) q.set("origin", from);
  return "https://www.google.com/maps/dir/?" + q;
}
