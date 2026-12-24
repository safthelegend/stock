/* Ready-made directions from a school to a drop-off, written by
   tools/transit.ts and read by the portal's Directions tab. */

/* `line` is where a leg goes on the map: along the streets and tracks. */

/** On foot. `to` is where it ends; empty means the drop-off itself. */
export interface WalkLeg {
  kind: "walk";
  to: string;
  mins: number;
  miles: number;
  steps: { do: string; miles: number }[];
  line: string;
}
/** On a train or bus. Any of `lines` will do. */
export interface RideLeg {
  kind: "ride";
  mode: "subway" | "bus";
  lines: { id: string; toward: string[]; stops: number }[];
  /** what the platform sign says, e.g. "Uptown & The Bronx" */
  sign?: string;
  from: string;
  to: string;
  /** the stop just before yours */
  before?: string;
  /** minutes between trains or buses on a weekday afternoon */
  every: number;
  mins: number;
  line: string;
  /** each stop's place, first to last, as a map line */
  calls: string;
}
/** Changing lines without leaving the station or stop. */
interface ChangeLeg {
  kind: "change";
  at: string;
  mins: number;
}
export type PlanLeg = WalkLeg | RideLeg | ChangeLeg;
export interface Plan {
  /** door to door, including a typical wait */
  mins: number;
  walkMins: number;
  legs: PlanLeg[];
}
export interface SchoolPlans {
  school: string;
  /** the day whose timetable was used, YYYY-MM-DD */
  timetable: string;
  /** by drop-off slug; best first */
  to: Record<string, Plan[]>;
}

/** "Bronx High School of Science" -> "bronx-high-school-of-science" */
export function schoolSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/* Map lines are stored as Google's encoded polylines (5 decimals). */
export function encodeLine(points: [number, number][]): string {
  let out = "",
    lat = 0,
    lon = 0;
  const num = (v: number) => {
    let n = v < 0 ? ~(v << 1) : v << 1;
    while (n >= 32) {
      out += String.fromCharCode((32 | (n & 31)) + 63);
      n >>= 5;
    }
    out += String.fromCharCode(n + 63);
  };
  points.forEach(([a, b]) => {
    const y = Math.round(a * 1e5),
      x = Math.round(b * 1e5);
    num(y - lat);
    num(x - lon);
    lat = y;
    lon = x;
  });
  return out;
}
export function decodeLine(line: string): [number, number][] {
  const out: [number, number][] = [];
  let i = 0,
    lat = 0,
    lon = 0;
  const num = () => {
    let shift = 0,
      n = 0,
      b;
    do {
      b = line.charCodeAt(i++) - 63;
      n |= (b & 31) << shift;
      shift += 5;
    } while (b >= 32);
    return n & 1 ? ~(n >> 1) : n >> 1;
  };
  while (i < line.length) {
    lat += num();
    lon += num();
    out.push([lat / 1e5, lon / 1e5]);
  }
  return out;
}
