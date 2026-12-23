/* Works out how to get from each delivering school to each drop-off by subway,
   bus or foot, and saves it for the portal's Directions tab.

     npm run transit                 the latest Wednesday
     npm run transit -- 2026-12-16   a date of your choice

   Run it again when the MTA changes its timetables (a few times a year; bus
   timetables change every January, April, June and September), or after adding
   a school or drop-off. Pick a normal school-day Wednesday. Then check the
   printed routes make sense before committing them.

   Reads:  MTA timetables (GTFS), station entrances and platform signs
           (data.ny.gov), and street-by-street walking directions from
           OpenStreetMap's public Valhalla server (one request a second, and
           kept in a cache, as it asks).
   Writes: lib/data/transit/<school>.json   up to three ways to each drop-off
           lib/data/transit/stations.json   the subway stations near each one

   The MTA only allows its data to reach visitors through someone else's
   server, so the site must never call an MTA server from the browser. Saving
   the results here is what keeps us inside its terms:
   https://www.mta.info/developers/terms-and-conditions */

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { DROPOFFS } from "../lib/data/dropoffs";
import { SITES } from "../lib/data/sites";
import type { Plan, PlanLeg, RideLeg, SchoolPlans, WalkLeg } from "../lib/transit/plans";
import { encodeLine, schoolSlug } from "../lib/transit/plans";

const FEEDS = ["gtfs_subway", "gtfs_b", "gtfs_m", "gtfs_q", "gtfs_bx", "gtfs_busco"];
const FEED_URL = "https://rrgtfsfeeds.s3.amazonaws.com/";
const ENTRANCES_URL = "https://data.ny.gov/resource/i9wp-a4ja.json?$limit=5000";
const STATIONS_URL = "https://data.ny.gov/resource/39hk-dx4f.json?$limit=1000";
const WALK_URL = "https://valhalla1.openstreetmap.de/route";
const CACHE = process.env.TRANSIT_CACHE || join(tmpdir(), "stb-transit");
const OUT = "lib/data/transit";

/* Deliveries leave after lunch or after school. */
const WINDOW: [number, number] = [14.5 * 60, 17.5 * 60];
const LEAVE = Array.from({ length: 13 }, (_, i) => 14.75 * 60 + i * 10);
const MAX_RIDES = 3;
const WALK_M_PER_MIN = 4300 / 60; // an easy pace, carrying a box
const DETOUR = 1.3; // streets aren't straight lines
/* Minutes on foot count for more than minutes sitting down, because the box
   is heavy. This only picks the route; the times shown are the real ones. */
const WALK_WEIGHT = 1.6;
const CHANGE_COST = 5;

type LatLon = { lat: number; lon: number };
interface Stop extends LatLon {
  id: string;
  name: string;
  /** the station (or the bus stop itself): where you change lines */
  place: string;
  mode: "subway" | "bus";
}
interface Trip {
  head: string;
  /** id of the path it follows, in `shapes` */
  shape: string;
  arr: number[];
  dep: number[];
}
interface Pattern {
  route: string;
  mode: "subway" | "bus";
  stops: number[];
  board: boolean[];
  alight: boolean[];
  trips: Trip[];
}

/* ---------- small helpers ---------- */

const metres = (a: LatLon, b: LatLon) =>
  Math.hypot(
    (a.lat - b.lat) * 111320,
    (a.lon - b.lon) * 111320 * Math.cos((a.lat * Math.PI) / 180),
  );
const median = (v: number[]) => v.slice().sort((a, b) => a - b)[v.length >> 1];
const minutes = (hms: string) => {
  const [h, m, s] = hms.split(":").map(Number);
  return h * 60 + m + s / 60;
};
function push<K, V>(map: Map<K, V[]>, key: K, value: V) {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}
function splitCsv(line: string): string[] {
  if (!line.includes('"')) return line.split(",");
  const out: string[] = [];
  let cell = "",
    quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (quoted && line[i + 1] === '"') cell += line[++i];
      else quoted = !quoted;
    } else if (c === "," && !quoted) {
      out.push(cell);
      cell = "";
    } else cell += c;
  }
  out.push(cell);
  return out;
}
/** Runs `row` for each line of a file inside a timetable zip. */
async function readTable(
  feed: string,
  file: string,
  row: (get: (col: string) => string) => void,
): Promise<void> {
  const child = spawn("unzip", ["-p", join(CACHE, feed + ".zip"), file], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  const closed = new Promise<number | null>((ok) => child.on("close", ok));
  let cols: Map<string, number> | null = null,
    cells: string[] = [];
  const get = (col: string) => (cells[cols!.get(col) ?? -1] || "").trim();
  const lines = createInterface({ input: child.stdout });
  lines.on("line", (line) => {
    if (!cols) cols = new Map(splitCsv(line.replace(/^\uFEFF/, "")).map((c, i) => [c.trim(), i]));
    else if (line) {
      cells = splitCsv(line);
      row(get);
    }
  });
  await new Promise((ok) => lines.on("close", ok));
  if ((await closed) !== 0) throw new Error(`Couldn't read ${file} in ${feed}.zip`);
}
async function download(url: string, name: string): Promise<string> {
  const path = join(CACHE, name);
  if (existsSync(path)) return path;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  await writeFile(path + ".part", Buffer.from(await r.arrayBuffer()));
  await rename(path + ".part", path);
  return path;
}

/* Bus stops and signs are in capitals: "BEDFORD AV/CAMPUS RD". */
const KEEP_CAPS = /^(LGA|JFK|LIRR|II|III|NYC|SBS|LTD|CUNY|LIU)$/;
function readable(s: string): string {
  const plain = s.replace(/\bvia\b/g, "VIA");
  if (plain !== plain.toUpperCase()) return s;
  return plain
    .replace(/\s+/g, " ")
    .replace(/\s*\/\s*/g, " / ")
    .replace(/[A-Z0-9']+/g, (w) => (KEEP_CAPS.test(w) ? w : w[0] + w.slice(1).toLowerCase()));
}
/** Where a bus says it's going: the place, without the service type or route. */
const busSign = (s: string) =>
  readable(
    s
      .toUpperCase()
      .replace(/^[+ ]*(SELECT BUS( SERVICE)?|SBS|LIMITED|LTD|RUSH|LOCAL) /, "")
      .replace(/ VIA .*$/, "")
      .replace(/\bWLMSBRG\b/, "WILLIAMSBURG")
      .replace(/\bBRDG\b/, "BRIDGE")
      .replace(/\bPLZ\b/, "PLAZA"),
  );

/* ---------- the timetables, for one day ---------- */

async function loadNetwork(date: string) {
  const ymd = date.replace(/-/g, "");
  const day = new Date(date + "T12:00:00Z")
    .toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" })
    .toLowerCase();
  const stops: Stop[] = [];
  const stopIndex = new Map<string, number>();
  const patterns = new Map<string, Pattern>();
  const transfers: { from: string; to: string; mins: number }[] = [];
  const shapes = new Map<string, [number, number][]>(),
    running = new Set<string>();

  const loadFeed = async (feed: string) => {
    const mode = feed === "gtfs_subway" ? ("subway" as const) : ("bus" as const);
    const services = new Set<string>(),
      names = new Map<string, string>();
    await readTable(feed, "calendar.txt", (g) => {
      if (g(day) === "1" && g("start_date") <= ymd && g("end_date") >= ymd)
        services.add(g("service_id"));
    });
    await readTable(feed, "calendar_dates.txt", (g) => {
      if (g("date") !== ymd) return;
      if (g("exception_type") === "1") services.add(g("service_id"));
      else services.delete(g("service_id"));
    });
    if (!services.size) throw new Error(`${feed} has no service on ${date}. Pick another date.`);
    await readTable(feed, "routes.txt", (g) => {
      // Express buses cost more and are built for commuters, so they're left out.
      const name = g("route_short_name");
      // The express 6, 7 and F (6X, 7X, FX) go by the plain name on every sign.
      if (!/^(BM|QM|BXM|SIM|X)\d/i.test(name))
        names.set(g("route_id"), mode === "subway" ? name.replace(/X$/, "") : name);
    });
    const trips = new Map<
      string,
      Trip & { route: string; seq: number[]; on: string; off: string }
    >();
    await readTable(feed, "trips.txt", (g) => {
      const route = names.get(g("route_id"));
      if (!route || !services.has(g("service_id"))) return;
      trips.set(g("trip_id"), {
        route,
        head: mode === "bus" ? busSign(g("trip_headsign")) : g("trip_headsign"),
        shape: feed + ":" + g("shape_id"),
        seq: [],
        arr: [],
        dep: [],
        on: "",
        off: "",
      });
    });
    const local = new Map<string, number>();
    await readTable(feed, "stops.txt", (g) => {
      if (g("location_type") === "1") return;
      const id = mode + ":" + g("stop_id");
      let i = stopIndex.get(id);
      if (i === undefined) {
        i = stops.length;
        stopIndex.set(id, i);
        stops.push({
          id,
          name: readable(g("stop_name")),
          place: mode + ":" + (g("parent_station") || g("stop_id")),
          mode,
          lat: Number(g("stop_lat")),
          lon: Number(g("stop_lon")),
        });
      }
      local.set(g("stop_id"), i);
    });
    await readTable(feed, "stop_times.txt", (g) => {
      const t = trips.get(g("trip_id"));
      if (!t) return;
      t.seq.push(local.get(g("stop_id"))!);
      t.arr.push(minutes(g("arrival_time")));
      t.dep.push(minutes(g("departure_time")));
      t.on += g("pickup_type") === "1" ? "0" : "1";
      t.off += g("drop_off_type") === "1" ? "0" : "1";
    });
    trips.forEach((t) => {
      const n = t.seq.length;
      if (n < 2 || t.arr[n - 1] < WINDOW[0] - 30 || t.dep[0] > WINDOW[1] + 120) return;
      const key = [mode, t.route, t.on, t.off, t.seq.join(".")].join("|");
      let p = patterns.get(key);
      if (!p) {
        p = {
          route: t.route,
          mode,
          stops: t.seq,
          board: Array.from(t.on, (c) => c === "1"),
          alight: Array.from(t.off, (c) => c === "1"),
          trips: [],
        };
        patterns.set(key, p);
      }
      p.trips.push({ head: t.head, shape: t.shape, arr: t.arr, dep: t.dep });
      running.add(t.shape);
    });
    const order = new Map<string, number[]>();
    await readTable(feed, "shapes.txt", (g) => {
      const id = feed + ":" + g("shape_id");
      if (!running.has(id)) return;
      push(shapes, id, [Number(g("shape_pt_lat")), Number(g("shape_pt_lon"))] as [number, number]);
      push(order, id, Number(g("shape_pt_sequence")));
    });
    order.forEach((seq, id) => {
      if (seq.some((n, i) => i > 0 && n < seq[i - 1])) throw new Error(`${id} is out of order`);
    });
    if (mode === "subway")
      await readTable(feed, "transfers.txt", (g) => {
        transfers.push({
          from: "subway:" + g("from_stop_id"),
          to: "subway:" + g("to_stop_id"),
          mins: Math.max(2, Number(g("min_transfer_time") || 180) / 60),
        });
      });
  };
  for (const feed of FEEDS) await loadFeed(feed); // one at a time: stop_times are huge
  const all = [...patterns.values()];
  all.forEach((p) => p.trips.sort((a, b) => a.dep[0] - b.dep[0]));
  return { stops, patterns: all, transfers, shapes };
}

/* ---------- subway doors and platform signs ---------- */

interface Entrance extends LatLon {
  enter: boolean;
  exit: boolean;
}
interface Station extends LatLon {
  name: string;
  complex: string;
  routes: string[];
  signs: { N: string; S: string };
  doors: Entrance[];
}
async function loadStations(): Promise<Map<string, Station>> {
  const [doorsPath, stationsPath] = await Promise.all([
    download(ENTRANCES_URL, "entrances.json"),
    download(STATIONS_URL, "stations.json"),
  ]);
  const out = new Map<string, Station>();
  for (const s of JSON.parse(await readFile(stationsPath, "utf8")) as Record<string, string>[])
    out.set("subway:" + s.gtfs_stop_id, {
      name: s.stop_name,
      complex: s.complex_id,
      routes: s.daytime_routes.split(/\s+/),
      signs: { N: s.north_direction_label || "", S: s.south_direction_label || "" },
      lat: Number(s.gtfs_latitude),
      lon: Number(s.gtfs_longitude),
      doors: [],
    });
  for (const d of JSON.parse(await readFile(doorsPath, "utf8")) as Record<string, string>[])
    out.get("subway:" + d.gtfs_stop_id)?.doors.push({
      lat: Number(d.entrance_latitude),
      lon: Number(d.entrance_longitude),
      enter: d.entry_allowed === "YES",
      exit: d.exit_allowed === "YES",
    });
  return out;
}

/** Labels like "Outbound" don't say where the train is going, so the app
    gives the last stop instead. */
const platformSign = (label = "") =>
  /^(Out|In|North|South|East|West)bound$|^Last Stop$/i.test(label) ? undefined : label || undefined;

/* ---------- the way a train or bus goes ---------- */

/** The part of a route's path between its first and last stop here, along
    the real streets and tracks. Falls back to joining up the stops. */
function follow(path: [number, number][], calls: LatLon[]): [number, number][] {
  const straight = calls.map((c): [number, number] => [c.lat, c.lon]);
  const point = (p: [number, number]): LatLon => ({ lat: p[0], lon: p[1] });
  // The nearest spot on the path to each stop, never going back, so a route
  // that loops or doubles back is followed the way it runs.
  const spots: { i: number; at: [number, number] }[] = [];
  let from = 0;
  for (const c of calls) {
    let best = Infinity,
      spot = { i: from, at: path[from] };
    for (let i = from; i < path.length - 1; i++) {
      const a = path[i],
        b = path[i + 1],
        k = Math.cos((c.lat * Math.PI) / 180);
      const dx = (b[1] - a[1]) * k,
        dy = b[0] - a[0];
      const t = Math.max(
        0,
        Math.min(1, ((c.lon - a[1]) * k * dx + (c.lat - a[0]) * dy) / (dx * dx + dy * dy || 1e-18)),
      );
      const at: [number, number] = [a[0] + dy * t, a[1] + (b[1] - a[1]) * t];
      const m = metres(point(at), c);
      if (m < best) {
        best = m;
        spot = { i, at };
      } else if (best < 60 && m > best + 500) break;
    }
    if (best > 120) return straight;
    spots.push(spot);
    from = spot.i;
  }
  const a = spots[0],
    b = spots[spots.length - 1];
  return thin([a.at, ...path.slice(a.i + 1, b.i + 1), b.at]);
}
/** Drops points that a straight line passes within 3 m of (Douglas-Peucker). */
function thin(line: [number, number][]): [number, number][] {
  if (line.length < 3) return line;
  const a = line[0],
    b = line[line.length - 1],
    k = Math.cos((a[0] * Math.PI) / 180) * 111320;
  const bx = (b[1] - a[1]) * k,
    by = (b[0] - a[0]) * 111320,
    len = Math.hypot(bx, by);
  let far = 0,
    at = 0;
  for (let i = 1; i < line.length - 1; i++) {
    const x = (line[i][1] - a[1]) * k,
      y = (line[i][0] - a[0]) * 111320;
    const d = len ? Math.abs(x * by - y * bx) / len : Math.hypot(x, y);
    if (d > far) {
      far = d;
      at = i;
    }
  }
  if (far <= 3) return [a, b];
  return [...thin(line.slice(0, at + 1)).slice(0, -1), ...thin(line.slice(at))];
}

/* ---------- walking, street by street ---------- */

interface Maneuver {
  type: number;
  length: number;
  time: number;
  street_names?: string[];
}
const SHORT: [RegExp, string][] = [
  [/\bAvenue\b/g, "Ave"],
  [/\bStreet\b/g, "St"],
  [/\bRoad\b/g, "Rd"],
  [/\bBoulevard\b/g, "Blvd"],
  [/\bPlace\b/g, "Pl"],
  [/\bParkway\b/g, "Pkwy"],
  [/\bDrive\b/g, "Dr"],
  [/\bCourt\b/g, "Ct"],
  [/\b(East|West|North|South) (?=\d)/g, "$1 "],
];
/** The name on the street sign: "West St", not "NY 9A North". */
const signName = (names: string[]) =>
  (names.find((n) => !/^(NY|US|I|Route) ?-?\d/.test(n)) || names[0]).replace(/ Bike Path$/, "");
const shorten = (s: string) => SHORT.reduce((t, [re, to]) => t.replace(re, to), s);
const COMPASS = [
  "north",
  "northeast",
  "east",
  "southeast",
  "south",
  "southwest",
  "west",
  "northwest",
];
const compass = (deg: number) => COMPASS[Math.round(deg / 45) % 8];

/* The router counts every mapped path and crossing as a turn. Only named
   streets are kept, with the bits between them folded in, and directions and
   turns are measured along the walk itself, since the router's own describe
   only the first few feet. */
function walkSteps(maneuvers: Maneuver[], path: [number, number][]): WalkLeg["steps"] {
  const along = [0];
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]].map(([lat, lon]) => ({ lat, lon }));
    along.push(along[i - 1] + metres(a, b) / 1609.34);
  }
  const end = along[along.length - 1],
    scale = end / (maneuvers.reduce((t, m) => t + m.length, 0) || 1);
  const at = (mi: number): LatLon => {
    const want = Math.min(end, Math.max(0, mi));
    const i = Math.max(
      1,
      along.findIndex((d) => d >= want - 1e-9),
    );
    const f = (want - along[i - 1]) / (along[i] - along[i - 1] || 1);
    return {
      lat: path[i - 1][0] + (path[i][0] - path[i - 1][0]) * f,
      lon: path[i - 1][1] + (path[i][1] - path[i - 1][1]) * f,
    };
  };
  const heading = (from: number, to: number) => {
    const a = at(from),
      b = at(to);
    const x = (b.lon - a.lon) * Math.cos((a.lat * Math.PI) / 180);
    return ((Math.atan2(x, b.lat - a.lat) * 180) / Math.PI + 360) % 360;
  };
  const parts: { street: string; miles: number; from: number; to: number }[] = [];
  let done = 0,
    loose = 0;
  for (const m of maneuvers) {
    const from = done,
      street = m.street_names?.length ? shorten(signName(m.street_names)) : "";
    done += m.length * scale;
    const last = parts[parts.length - 1];
    if (!street) {
      if (last) last.miles += m.length;
      else loose += m.length;
    } else if (last?.street === street) {
      last.miles += m.length;
      last.to = done;
    } else {
      parts.push({ street, miles: m.length + loose, from, to: done });
      loose = 0;
    }
  }
  // A few feet along a street while crossing it isn't a step.
  const kept: typeof parts = [];
  for (const p of parts) {
    const last = kept[kept.length - 1];
    if (last?.street === p.street) {
      last.miles += p.miles;
      last.to = p.to;
    } else if (p.miles >= 0.02) kept.push({ ...p });
  }
  return kept.map((p, i) => {
    const miles = Math.round(p.miles * 100) / 100;
    if (!i)
      return {
        do: `Walk ${compass(heading(p.from, Math.min(p.to, p.from + 0.1)))} on ${p.street}`,
        miles,
      };
    const before = kept[i - 1];
    const turn =
      ((heading(p.from, Math.min(p.to, p.from + 0.03)) -
        heading(Math.max(before.from, before.to - 0.03), before.to) +
        540) %
        360) -
      180;
    const how =
      Math.abs(turn) < 35 ? "Keep going onto" : turn > 0 ? "Turn right on" : "Turn left on";
    return { do: `${how} ${p.street}`, miles };
  });
}

type Walk = Pick<WalkLeg, "mins" | "miles" | "steps" | "line">;
type RawWalk = { mins: number; miles: number; maneuvers: Maneuver[]; shape: string };
let walks: Record<string, RawWalk> = {};
const toWalk = (w: RawWalk): Walk => ({
  mins: w.mins,
  miles: w.miles,
  steps: walkSteps(w.maneuvers, decode6(w.shape)),
  line: encodeLine(decode6(w.shape)),
});
let lastAsk = 0;
/** One request a second, and never the same walk twice. */
let asking: Promise<unknown> = Promise.resolve();
function walk(a: LatLon, b: LatLon): Promise<Walk> {
  const key = [a.lat, a.lon, b.lat, b.lon].map((x) => x.toFixed(5)).join(",");
  const ask = async () => {
    if (walks[key]) return toWalk(walks[key]);
    for (let attempt = 0; ; attempt++) {
      await new Promise((ok) =>
        setTimeout(ok, Math.max(0, lastAsk + 1050 * 3 ** attempt - Date.now())),
      );
      lastAsk = Date.now();
      const r = await fetch(WALK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "User-Agent": "transit-plan-builder/1.0" },
        body: JSON.stringify({
          locations: [a, b].map(({ lat, lon }) => ({ lat, lon })),
          costing: "pedestrian",
          // Along streets with names, not the separately mapped sidewalks.
          costing_options: {
            pedestrian: {
              walkway_factor: 6,
              sidewalk_factor: 6,
              alley_factor: 6,
              driveway_factor: 8,
              step_penalty: 60,
              walking_speed: 4.3,
            },
          },
          units: "miles",
        }),
      });
      if (!r.ok) {
        if (attempt >= 4) throw new Error(`walking directions: ${r.status} for ${key}`);
        continue;
      }
      const { trip } = (await r.json()) as {
        trip: {
          summary: { length: number; time: number };
          legs: { maneuvers: Maneuver[]; shape: string }[];
        };
      };
      walks[key] = {
        mins: Math.max(1, Math.round(trip.summary.time / 60)),
        miles: Math.round(trip.summary.length * 100) / 100,
        maneuvers: trip.legs[0].maneuvers.map(({ type, length, time, street_names }) => ({
          type,
          length,
          time,
          street_names,
        })),
        shape: trip.legs[0].shape,
      };
      await writeFile(join(CACHE, "walks-raw.json"), JSON.stringify(walks));
      return toWalk(walks[key]);
    }
  };
  const next = asking.then(ask);
  asking = next.catch(() => {});
  return next;
}
function decode6(s: string): [number, number][] {
  const out: [number, number][] = [];
  let i = 0,
    lat = 0,
    lon = 0;
  const num = () => {
    let shift = 0,
      n = 0,
      b;
    do {
      b = s.charCodeAt(i++) - 63;
      n |= (b & 31) << shift;
      shift += 5;
    } while (b >= 32);
    return n & 1 ? ~(n >> 1) : n >> 1;
  };
  while (i < s.length) {
    lat += num();
    lon += num();
    out.push([lat / 1e6, lon / 1e6]);
  }
  return out;
}

/* ---------- finding routes ---------- */

interface Found {
  from: string; // place you board at
  to: string; // place you get off at
}

async function main() {
  const arg = process.argv[2];
  if (arg && !/^\d{4}-\d{2}-\d{2}$/.test(arg)) throw new Error("Dates look like 2026-12-16.");
  const wed = new Date();
  wed.setUTCDate(wed.getUTCDate() - ((wed.getUTCDay() + 4) % 7));
  const date = arg || wed.toISOString().slice(0, 10);

  await mkdir(CACHE, { recursive: true });
  await Promise.all(FEEDS.map((f) => download(FEED_URL + f + ".zip", f + ".zip")));
  if (existsSync(join(CACHE, "walks-raw.json")))
    walks = JSON.parse(await readFile(join(CACHE, "walks-raw.json"), "utf8"));
  const [net, stations] = [await loadNetwork(date), await loadStations()];
  const { stops, patterns, shapes } = net;
  console.log(`Timetable for ${date}: ${stops.length} stops, ${patterns.length} route patterns.`);

  const members = new Map<string, number[]>(); // place -> its stops
  stops.forEach((s, i) => push(members, s.place, i));
  const through = new Map<number, [number, number][]>(); // stop -> [pattern, position]
  patterns.forEach((p, pi) => p.stops.forEach((s, i) => push(through, s, [pi, i])));

  /** How far a place is, on foot, using the subway door nearest to you. */
  function door(place: string, to: LatLon, use: "enter" | "exit"): LatLon {
    const s = stops[members.get(place)![0]];
    const doors = (stations.get(place)?.doors || []).filter((d) => d[use]);
    if (!doors.length) return s;
    return doors.reduce((a, b) => (metres(a, to) <= metres(b, to) ? a : b));
  }
  const guess = (m: number) => (m * DETOUR) / WALK_M_PER_MIN;

  // Changing lines: marked subway transfers, other platforms, and short walks.
  const foot = new Map<number, [number, number][]>();
  const link = (a: string, b: string, mins: number) =>
    members.get(a)?.forEach((i) =>
      members.get(b)?.forEach((j) => {
        if (i !== j) push(foot, i, [j, mins]);
      }),
    );
  net.transfers.forEach((t) => link(t.from, t.to, t.mins));
  /* Some free transfers (59 St to Lexington Av/63 St) mean leaving one station
     and walking to another, so only those within one complex count as inside. */
  const inStation = new Map(
    net.transfers
      .filter((t) => stations.get(t.from)?.complex === stations.get(t.to)?.complex)
      .map((t) => [t.from + ">" + t.to, t.mins]),
  );
  const cell = (p: LatLon) => [Math.floor(p.lat * 300), Math.floor(p.lon * 300)];
  const grid = new Map<string, { place: string; at: LatLon }[]>();
  const placesNear: { place: string; at: LatLon }[] = [];
  members.forEach((list, place) => {
    const at = stations.get(place)?.doors.length ? stations.get(place)!.doors : [stops[list[0]]];
    at.forEach((a) => placesNear.push({ place, at: a }));
  });
  placesNear.forEach((p) => push(grid, cell(p.at).join(), p));
  const modeOf = (place: string) => stops[members.get(place)![0]].mode;
  const shortWalks = new Map<string, number>();
  placesNear.forEach((p) => {
    const [y, x] = cell(p.at);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        grid.get([y + dy, x + dx].join())?.forEach((q) => {
          if (q.place === p.place) return;
          if (modeOf(p.place) === "subway" && modeOf(q.place) === "subway") return;
          const m = metres(p.at, q.at);
          if (m > 240) return;
          const key = p.place + ">" + q.place;
          shortWalks.set(key, Math.min(shortWalks.get(key) ?? Infinity, m));
        });
  });
  shortWalks.forEach((m, key) => {
    const [a, b] = key.split(">");
    link(a, b, guess(m) * WALK_WEIGHT + 1);
  });

  /** The stops near a point, with how long they are to walk to (weighted). */
  function near(p: LatLon, use: "enter" | "exit"): [number, number][] {
    const out: [number, number][] = [];
    members.forEach((list, place) => {
      const m = metres(p, door(place, p, use));
      if (m <= (modeOf(place) === "subway" ? 1500 : 700))
        list.forEach((i) => out.push([i, guess(m) * WALK_WEIGHT]));
    });
    return out;
  }

  /* RAPTOR: the earliest you can reach every stop with one ride, then two,
     then three. (Delling, Pajor & Werneck, "Round-Based Public Transit
     Routing".) */
  type Came = { ride?: [number, number, number]; walk?: number };
  function explore(leave: number, access: [number, number][]) {
    const best = new Float64Array(stops.length).fill(Infinity);
    let prev = new Float64Array(stops.length).fill(Infinity);
    let marked = new Set<number>();
    access.forEach(([s, w]) => {
      prev[s] = best[s] = leave + w;
      marked.add(s);
    });
    const rounds: { at: Float64Array; came: Map<number, Came> }[] = [{ at: prev, came: new Map() }];
    for (let k = 1; k <= MAX_RIDES; k++) {
      const at = new Float64Array(stops.length).fill(Infinity),
        came = new Map<number, Came>(),
        start = new Map<number, number>();
      marked.forEach((s) =>
        through.get(s)?.forEach(([p, i]) => {
          if (i < (start.get(p) ?? Infinity)) start.set(p, i);
        }),
      );
      marked = new Set();
      start.forEach((from, pi) => {
        const p = patterns[pi];
        let trip = -1,
          on = -1;
        for (let i = from; i < p.stops.length; i++) {
          const s = p.stops[i];
          if (trip >= 0 && p.alight[i] && p.trips[trip].arr[i] < best[s]) {
            at[s] = best[s] = p.trips[trip].arr[i];
            came.set(s, { ride: [pi, on, i] });
            marked.add(s);
          }
          if (!p.board[i] || prev[s] === Infinity) continue;
          const ready = prev[s] + 1;
          let t = trip < 0 ? p.trips.length : trip;
          while (t > 0 && p.trips[t - 1].dep[i] >= ready) t--;
          if (t < p.trips.length && t !== trip) {
            trip = t;
            on = i;
          }
        }
      });
      const rode = [...marked].map((s) => [s, at[s]] as const);
      rode.forEach(([s, time]) =>
        foot.get(s)?.forEach(([to, mins]) => {
          if (time + mins >= best[to]) return;
          at[to] = best[to] = time + mins;
          came.set(to, { walk: s });
          marked.add(to);
        }),
      );
      rounds.push({ at, came });
      prev = at;
    }
    return rounds;
  }
  function ridesTo(rounds: ReturnType<typeof explore>, k: number, stop: number): Found[] | null {
    const out: Found[] = [];
    for (let s = stop; k > 0; k--) {
      let c = rounds[k].came.get(s);
      if (c?.walk !== undefined) c = rounds[k].came.get((s = c.walk));
      if (!c?.ride) return null; // the ride's end was itself bettered on foot
      const [pi, on, off] = c.ride;
      const p = patterns[pi];
      out.unshift({ from: stops[p.stops[on]].place, to: stops[p.stops[off]].place });
      s = p.stops[on];
    }
    return out;
  }

  /* Every line that makes this hop directly, how often one comes, and how
     long it takes. Lines much slower than the best are dropped. */
  type Service = Omit<RideLeg, "kind"> & { side: string };
  const services = new Map<string, Service | null>();
  function service({ from, to }: Found): Service | null {
    const key = from + ">" + to;
    if (services.has(key)) return services.get(key)!;
    const seen: {
      route: string;
      side: number;
      ride: number;
      head: string;
      shape: string;
      path: number[];
    }[] = [];
    members.get(from)!.forEach((s) =>
      through.get(s)?.forEach(([pi, i]) => {
        const p = patterns[pi];
        const j = p.stops.findIndex((x, n) => n > i && stops[x].place === to && p.alight[n]);
        if (j < 0 || !p.board[i]) return;
        p.trips.forEach((t) => {
          if (t.dep[i] < WINDOW[0] || t.dep[i] > WINDOW[1]) return;
          const path = p.stops.slice(i, j + 1);
          seen.push({
            route: p.route,
            side: s,
            ride: t.arr[j] - t.dep[i],
            head: t.head,
            shape: t.shape,
            path,
          });
        });
      }),
    );
    const bySide = new Map<number, typeof seen>();
    seen.forEach((t) => push(bySide, t.side, t));
    const mine = [...bySide.values()].sort((a, b) => b.length - a.length)[0] || [];
    const byRoute = new Map<string, typeof seen>();
    mine.forEach((t) => push(byRoute, t.route, t));
    const lines = [...byRoute]
      .map(([route, list]) => ({ route, list, ride: median(list.map((t) => t.ride)) }))
      .filter((l) => l.list.length >= 4); // not the odd school trip or re-route
    let result: Service | null = null;
    if (lines.length) {
      const fastest = Math.min(...lines.map((l) => l.ride));
      const good = lines
        .filter((l) => l.ride <= fastest + 4)
        .sort((a, b) => b.list.length - a.list.length);
      const common = (list: string[]) => {
        const n = new Map<string, number>();
        list.forEach((x) => n.set(x, (n.get(x) || 0) + 1));
        return [...n].sort((a, b) => b[1] - a[1]).map(([x]) => x);
      };
      const kept = good.flatMap((l) => l.list);
      const usual = good.map((l) => {
        const path = common(l.list.map((t) => t.path.join()))[0]
          .split(",")
          .map(Number);
        const shape = common(
          l.list.filter((t) => t.path.join() === path.join()).map((t) => t.shape),
        )[0];
        return {
          route: l.route,
          toward: common(l.list.map((t) => t.head)).slice(0, 2),
          path,
          shape,
        };
      });
      const before = new Set(usual.map((u) => stops[u.path[u.path.length - 2]].name));
      const mode = stops[mine[0].side].mode;
      const side = stops[mine[0].side].id;
      const st = stations.get(from);
      result = {
        mode,
        lines: usual.map((u) => ({ id: u.route, toward: u.toward, stops: u.path.length - 1 })),
        sign: platformSign(mode === "subway" ? st?.signs[side.slice(-1) as "N" | "S"] : ""),
        from: stops[mine[0].side].name,
        to: stops[members.get(to)![0]].name,
        before: before.size === 1 && usual[0].path.length > 2 ? [...before][0] : undefined,
        every: Math.max(1, Math.round((WINDOW[1] - WINDOW[0]) / kept.length)),
        mins: Math.max(1, Math.round(median(kept.map((t) => t.ride)))),
        line: encodeLine(
          follow(
            shapes.get(usual[0].shape) || [],
            usual[0].path.map((s) => stops[s]),
          ),
        ),
        calls: encodeLine(usual[0].path.map((s) => [stops[s].lat, stops[s].lon])),
        side,
      };
    }
    services.set(key, result);
    return result;
  }
  const wait = (s: Service) => Math.min(15, s.every / 2);
  const point = (place: string) => stops[members.get(place)![0]];

  /** What the trip is expected to cost, with time on foot weighted. */
  function cost(a: LatLon, b: LatLon, rides: Found[]): number {
    let total = 0,
      at: LatLon = a,
      last = "";
    for (const r of rides) {
      const s = service(r);
      if (!s) return Infinity;
      const inside = inStation.get(last + ">" + r.from);
      if (last === r.from) total += 1;
      else if (last && inside !== undefined) total += inside;
      else {
        const from = last ? door(last, point(r.from), "exit") : at;
        total += guess(metres(from, door(r.from, from, "enter"))) * WALK_WEIGHT;
      }
      // Buses sit in traffic, so their timetable is a little hopeful.
      total += wait(s) + s.mins * (s.mode === "bus" ? 1.15 : 1);
      last = r.to;
      at = point(r.to);
    }
    total += guess(metres(door(last, b, "exit"), b)) * WALK_WEIGHT;
    return total + CHANGE_COST * (rides.length - 1);
  }
  const sameLines = (a: Found[], b: Found[]) =>
    a.length === b.length &&
    a.every((r, i) => {
      const x = new Set(service(r)!.lines.map((l) => l.id));
      return service(b[i])!.lines.some((l) => x.has(l.id));
    });

  /* A second way is worth showing when it's a real alternative: not mostly
     walking, and not the first way plus a bus that barely saves a step. */
  function worthOffering(plan: Plan, first: Plan): boolean {
    if (plan.walkMins > Math.max(20, first.walkMins + 8)) return false;
    const lines = (p: Plan) =>
      p.legs.flatMap((l) => (l.kind === "ride" ? [l.lines.map((x) => x.id).join()] : []));
    const mine = lines(plan);
    const extra = lines(first).every((l) => mine.includes(l)) && mine.length > lines(first).length;
    return !extra || first.walkMins - plan.walkMins >= 5;
  }

  async function write(a: LatLon, b: LatLon, rides: Found[]): Promise<Plan> {
    const legs: PlanLeg[] = [];
    const add = async (from: LatLon, to: LatLon, label: string) => {
      if (metres(from, to) < 15) return;
      legs.push({ kind: "walk", to: label, ...(await walk(from, to)) });
    };
    let last = "";
    for (const r of rides) {
      const { side: _side, ...s } = service(r)!;
      void _side;
      const spot = s.mode === "subway" ? `${s.from} station` : `the bus stop at ${s.from}`;
      const inside = inStation.get(last + ">" + r.from);
      if (last === r.from || (last && inside !== undefined))
        legs.push({ kind: "change", at: s.from, mins: Math.round(inside ?? 2) });
      else {
        const from = last ? door(last, point(r.from), "exit") : a;
        await add(from, door(r.from, from, "enter"), spot);
      }
      legs.push({ kind: "ride", ...s });
      last = r.to;
    }
    await add(last ? door(last, b, "exit") : a, b, "");
    const waits = rides.reduce((t, r) => t + wait(service(r)!), 0);
    const walkMins = legs.reduce((t, l) => t + (l.kind === "walk" ? l.mins : 0), 0);
    return {
      mins: Math.round(legs.reduce((t, l) => t + l.mins, waits)),
      walkMins,
      legs,
    };
  }

  const geo = JSON.parse(await readFile("public/assets/geo/sites.json", "utf8")) as {
    sites: (LatLon & { name: string })[];
  };
  const exits = new Map(DROPOFFS.map((d) => [d.slug, near(d, "exit")]));
  const schools = SITES.filter((s) => s.status === "active" && s.dropoffs?.length);
  const files: Record<string, string> = {};

  for (const school of schools) {
    const a = geo.sites.find((s) => s.name === school.name);
    if (!a) throw new Error(`${school.name} has no pin in sites.json`);
    const access = near(a, "enter");
    const runs = LEAVE.map((t) => explore(t, access));
    const to: SchoolPlans["to"] = {};
    console.log(`\n${school.name}`);
    for (const d of DROPOFFS) {
      const found = new Map<string, Found[]>();
      for (const rounds of runs)
        for (let k = 1; k <= MAX_RIDES; k++) {
          let arrive = Infinity,
            stop = -1;
          exits.get(d.slug)!.forEach(([s, w]) => {
            if (rounds[k].at[s] + w < arrive) {
              arrive = rounds[k].at[s] + w;
              stop = s;
            }
          });
          const rides = stop < 0 ? null : ridesTo(rounds, k, stop);
          if (rides) found.set(rides.map((r) => r.from + ">" + r.to).join("|"), rides);
        }
      type Choice = { rides: Found[]; cost: number };
      const ranked: Choice[] = [...found.values()]
        .map((rides) => ({ rides, cost: cost(a, d, rides) }))
        .filter((x) => x.cost < Infinity)
        .sort((x, y) => x.cost - y.cost);
      const onFoot = guess(metres(a, d));
      // The best few by estimate, then put in order by their real walking times.
      const picks: Choice[] = [];
      const real: { plan: Plan; cost: number }[] = [];
      for (const r of ranked) {
        if (real.length === 3 || picks.length === 7 || onFoot <= 9) break;
        if (picks.length && r.cost > picks[0].cost * 1.35 + 4) break;
        if (onFoot * WALK_WEIGHT <= r.cost * 0.9) break;
        if (picks.some((p) => sameLines(p.rides, r.rides))) continue;
        picks.push(r);
        const plan = await write(a, d, r.rides);
        // Rivers, rail yards and reservoirs can make a short walk a long one.
        if (real.length && plan.walkMins > Math.max(20, real[0].plan.walkMins + 8)) continue;
        real.push({
          plan,
          cost: plan.mins + plan.walkMins * (WALK_WEIGHT - 1) + CHANGE_COST * (r.rides.length - 1),
        });
      }
      real.sort((x, y) => x.cost - y.cost);
      const plans: Plan[] = real.slice(0, 1).map((x) => x.plan);
      const second = real.slice(1).find((x) => worthOffering(x.plan, plans[0]));
      if (second) plans.push(second.plan);
      if (onFoot <= 28) plans.push(await write(a, d, []));
      if (!plans.length) throw new Error(`No way found from ${school.name} to ${d.title}`);
      to[d.slug] = plans;
      const brief = (p: Plan) =>
        `${p.mins} min: ` +
        p.legs
          .map((l) =>
            l.kind === "ride"
              ? `[${l.lines.map((x) => x.id).join("/")}] ${l.from} to ${l.to} (${l.mins}m, every ${l.every}m)`
              : l.kind === "walk"
                ? `walk ${l.mins}m`
                : `change`,
          )
          .join(", ");
      console.log(`  ${d.slug}\n${plans.map((p) => "    " + brief(p)).join("\n")}`);
    }
    const file: SchoolPlans = { school: school.name, timetable: date, to };
    files[schoolSlug(school.name)] = JSON.stringify(file) + "\n";
  }

  // The subway stations near each drop-off, for the public page.
  const nearby: Record<string, { name: string; routes: string[]; mins: number }[]> = {};
  for (const d of DROPOFFS) {
    const byComplex = new Map<string, { s: Station; at: LatLon; m: number; routes: string[] }>();
    stations.forEach((s, place) => {
      if (!members.has(place)) return;
      const at = door(place, d, "exit"),
        m = metres(at, d),
        had = byComplex.get(s.complex);
      const routes = [...new Set([...(had?.routes || []), ...s.routes])].sort();
      if (!had || m < had.m) byComplex.set(s.complex, { s, at, m, routes });
      else had.routes = routes;
    });
    const close = [...byComplex.values()].sort((x, y) => x.m - y.m);
    nearby[d.slug] = [];
    for (const c of close.slice(0, 2)) {
      if (c.m > 1300 || (nearby[d.slug].length && c.m > 900)) continue;
      const { mins } = await walk(c.at, d);
      nearby[d.slug].push({ name: c.s.name, routes: c.routes, mins });
    }
  }
  files.stations = JSON.stringify(nearby, null, 1) + "\n";
  // Saved only now, so a run that's stopped partway leaves the old files be.
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  for (const [name, text] of Object.entries(files))
    await writeFile(join(OUT, name + ".json"), text);
  console.log(`\nSaved directions from ${schools.length} schools to ${DROPOFFS.length} drop-offs.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
