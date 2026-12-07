"use client";
/* ============================================================================
   The interactive network map in #network (port of assets/map.js).

   Built for a pitch: it has to show that we understand the scale of food
   insecurity in New York, and what this looks like if it spreads. It plays
   as a four-act sequence.

     Act 1  the need      — choropleth of one published indicator, by
                            community district. Real, cited, and the counts
                            in the caption are computed from the data file.
     Act 2  our story     — real, in the order it happened: each partner
                            school in the order it joined (SITES "joined")
                            with the fridge it delivers to, then any schools
                            we're in talks with. Ends on "today", which is
                            also where the map rests.
     Act 3  if it spreads — anonymous dots blooming across the districts with
                            the highest need. HYPOTHETICAL. A banner stays on
                            screen the whole time it runs, the dots are never
                            named as real schools, and the counter is scenario
                            arithmetic, not a forecast.
     Act 4  the ask       — hold, and hand off to Join the Movement.

   Leaflet loads client-only (dynamic import in the effect) and is torn down
   on unmount. Basemap tiles are the one third-party request the map makes,
   and only after a tap. The map shares the school filter with the home
   page's list through lib/stb/siteState.
   ========================================================================= */
import { useEffect, useRef, useState, type ReactNode } from "react";
import type * as Leaflet from "leaflet";
import { SITES, SITE_STATUS, RECEIVING_SITES, type Site, type ReceivingSite } from "@/lib/data/sites";
import { getSiteState, matchesSiteState, onSiteState } from "@/lib/stb/siteState";
import { isReduced } from "@/lib/stb/motion";
import { useMotion } from "@/lib/stb/useMotion";

const GEO_URL = "/assets/geo/nyc-cd.geojson";
const SITES_URL = "/assets/geo/sites.json";

/* OpenStreetMap's own tiles, greyed by design.css (inverted in dark themes).
   Attribution is required and rendered by Leaflet's own control. */
const TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

/* Same five-class ramp and breakpoints the legend prints, so the map reads
   without colour. */
const BREAKS = [10, 20, 30, 40];
const RAMP_OPACITY = [0.22, 0.38, 0.55, 0.73, 0.9];

function classOf(v: number | null | undefined): number {
  if (v === null || v === undefined) return -1;
  for (let i = 0; i < BREAKS.length; i++) if (v < BREAKS[i]) return i;
  return BREAKS.length;
}
function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

interface DistrictProps { name: string; borough: string; snap: number | null }
interface GeoMeta { indicator: string; geography_level: string; indicator_source: string; indicator_vintage: string }
interface GeoData { type: "FeatureCollection"; meta: GeoMeta; features: { type: "Feature"; properties: DistrictProps; geometry: unknown }[] }
interface SiteCoords { name: string; lat: number; lon: number; precision?: string }
interface SitesData { sites: SiteCoords[]; boroughView: Record<string, { lat: number; lon: number; zoom: number }> }
type Place = Site | ReceivingSite;
type DistrictLayer = Leaflet.Path & { feature: { properties: DistrictProps } };

interface Controller {
  engage(): void;
  start(): void;
  togglePlay(): void;
  scrub(t: number): void;
  setSpeed(x: number): void;
  setReduced(r: boolean): void;
}

const statusOf: Record<string, string> = {};
SITE_STATUS.forEach((s) => { statusOf[s.key] = s.label; });

/* Delivering schools in the order they joined. */
function partners(): Site[] {
  return SITES.filter((s) => s.status === "active").sort((a, b) => (a.joined || 99) - (b.joined || 99));
}

/* Act 2 (our story) has one step per partner school, plus one for the
   schools we're in talks with when there are any, so it's sized from SITES:
   adding a school never cuts the story short. Each step gets 2.6s, or less
   when there are many, so the act stays under about 18s. TODAY is where the
   map rests; everything after it follows on. */
const STORY_STEPS = partners().length + (SITES.some((s) => s.status === "conversation") ? 1 : 0);
const STEP_MS = Math.max(1600, Math.min(2600, Math.floor(18000 / Math.max(1, STORY_STEPS))));
const TODAY_MS = 7800 + STEP_MS * STORY_STEPS;
const TL = {
  ACT1: 0, SPOT_AT: 2600, SPOT_EACH: 1250, SPOT_N: 4,
  ACT2: 7800, STEP: STEP_MS, TODAY: TODAY_MS,
  ACT3A: TODAY_MS + 3000, ACT3B: TODAY_MS + 6000, ACT3C: TODAY_MS + 8800, ACT4: TODAY_MS + 12000, END: TODAY_MS + 15100,
};
const SEED_STOPS = [14, 27];   /* how far the bloom has got by 3B and 3C */
const SPEEDS = [1, 2, 5];

function fmtTime(ms: number): string {
  const s = Math.round(ms / 1000);
  return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2);
}
function lerpCount(t: number, t0: number, t1: number, n0: number, n1: number): number {
  if (t <= t0) return n0;
  if (t >= t1) return n1;
  return Math.round(n0 + (n1 - n0) * (t - t0) / (t1 - t0));
}
function namesOf(list: { name: string }[]): Record<string, 1> {
  const o: Record<string, 1> = {};
  list.forEach((p) => { o[p.name] = 1; });
  return o;
}
function joinNames(list: { name: string }[]): string {
  const n = list.map((p) => p.name);
  return n.length < 3 ? n.join(" and ") : n.slice(0, -1).join(", ") + ", and " + n[n.length - 1];
}
/* "the Essex Market Community Fridge", "The Friendly Fridge BX", and the
   Brooklyn fridge, whose exact spot isn't published, by borough. */
function fridgeName(n: string): string {
  if (n.indexOf("Brooklyn community fridge") === 0) return "a community fridge in Brooklyn";
  return /^the /i.test(n) ? n : "the " + n;
}

export default function NetworkMap({ summary }: { summary?: ReactNode }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<Controller | null>(null);
  const pendingEngage = useRef(false);
  const hud = {
    caption: useRef<HTMLParagraphElement>(null),
    schools: useRef<HTMLElement>(null),
    boroughs: useRef<HTMLElement>(null),
    schoolsLbl: useRef<HTMLSpanElement>(null),
    boroughsLbl: useRef<HTMLSpanElement>(null),
    mark: useRef<HTMLParagraphElement>(null),
    scrub: useRef<HTMLInputElement>(null),
    time: useRef<HTMLSpanElement>(null),
  };

  const [gateHidden, setGateHidden] = useState(false);
  const [meta, setMeta] = useState<GeoMeta | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const { reduced: motionReduced } = useMotion();

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    const abort = new AbortController();
    const cleanups: (() => void)[] = [];
    let map: Leaflet.Map | null = null;

    (async () => {
      const mod = await import("leaflet");
      if (disposed) return;
      const L = ((mod as unknown as { default?: typeof Leaflet }).default ?? mod) as typeof Leaflet;
      let reduced = isReduced();

      const m = L.map(host, {
        /* Zoom moves to the bottom-left: the top-left corner is where the
           projection watermark has to sit. */
        zoomControl: false,
        attributionControl: true,
        /* Set here as well as on the tiles: the tiles load only after a tap,
           and the zoom control needs the range before that. */
        minZoom: 9, maxZoom: 17,
        /* Touch and wheel both start disabled so the map never steals a
           scroll. They are handed back once the visitor deliberately engages. */
        scrollWheelZoom: false,
        dragging: !L.Browser.mobile,
        tap: false,
        keyboard: true,
      } as Leaflet.MapOptions);
      map = m;
      L.control.zoom({ position: "bottomleft" }).addTo(m);

      /* The street background comes from OpenStreetMap, so loading it sends
         the visitor's IP address there. It waits until someone taps, clicks
         or focuses the map. See privacy page. */
      const tiles = L.tileLayer(TILES, { attribution: TILE_ATTR, maxZoom: 17, minZoom: 9 });
      const loadTiles = () => { if (!m.hasLayer(tiles)) tiles.addTo(m); };
      const listen = (type: string, fn: EventListener, opts?: AddEventListenerOptions) => {
        host.addEventListener(type, fn, opts);
        cleanups.push(() => host.removeEventListener(type, fn, opts));
      };
      listen("pointerdown", loadTiles, { once: true });

      /* Panes keep the draw order stable no matter what order things load in. */
      m.createPane("choro").style.zIndex = "400";
      m.createPane("routes").style.zIndex = "450";
      m.createPane("pins").style.zIndex = "600";

      /* No pin clustering: with a handful of pins, merging them into "3 sites"
         bubbles hid the very schools the map is about. Overlapping labels are
         thinned out instead (declutterLabels). */
      const state = {
        geo: null as GeoData | null,
        sites: null as SitesData | null,
        choro: null as Leaflet.GeoJSON | null,
        markers: [] as { m: Leaflet.Marker; place: Place }[],
        routes: [] as Leaflet.Polyline[],
        seeds: [] as Leaflet.CircleMarker[],
        spotlit: null as DistrictLayer | null,
      };
      const timers = new Set<ReturnType<typeof setTimeout>>();
      cleanups.push(() => timers.forEach(clearTimeout));

      /* ---------- interaction gate: never hijack a scroll ---------- */
      function engage() {
        loadTiles();
        m.dragging.enable();
        m.scrollWheelZoom.enable();
        host!.classList.add("is-engaged");
        setGateHidden(true);
        m.invalidateSize();
      }
      listen("focusin", engage);
      /* Releasing the wheel back to the page when the pointer leaves keeps
         long scrolls through the section smooth on a trackpad. */
      listen("mouseleave", () => { m.scrollWheelZoom.disable(); });
      listen("mouseenter", () => { if (host.classList.contains("is-engaged")) m.scrollWheelZoom.enable(); });

      /* ---------- choropleth ---------- */
      function styleFor(feature?: { properties: DistrictProps }): Leaflet.PathOptions & { pane: string } {
        const c = classOf(feature?.properties.snap);
        return {
          pane: "choro",
          color: cssVar("--line") || "#888",
          weight: 1,
          dashArray: c < 0 ? "4 3" : undefined,
          fillColor: c < 0 ? cssVar("--bg") : cssVar("--brand"),
          fillOpacity: c < 0 ? 0.35 : RAMP_OPACITY[c],
        };
      }
      function drawChoropleth() {
        if (state.choro) m.removeLayer(state.choro);
        const choro = L.geoJSON(state.geo as unknown as GeoJSON.FeatureCollection, {
          pane: "choro",
          style: (f) => styleFor(f as unknown as { properties: DistrictProps }),
          onEachFeature: (f, layer) => {
            const p = f.properties as DistrictProps;
            const path = layer as DistrictLayer;
            const val = p.snap === null ? "no published value" : p.snap + "%";
            layer.bindTooltip("<strong>" + p.name + "</strong><br>" + p.borough + "<br>" + val, { sticky: true, className: "map-tip" });
            /* A district lifts under the cursor: brighter edge, brought to
               the front so its outline is never clipped by a neighbour. */
            layer.on("mouseover", () => {
              if (state.spotlit === path) return;
              path.setStyle({ weight: 2.5, color: cssVar("--accent"), fillOpacity: Math.min(0.95, (styleFor(path.feature).fillOpacity || 0.3) + 0.16) });
              path.bringToFront();
            });
            layer.on("mouseout", () => {
              if (state.spotlit === path) return;
              state.choro?.resetStyle(path);
            });
          },
        }).addTo(m);
        state.choro = choro;
      }

      /* Borough names, set once. */
      function drawBoroughLabels() {
        Object.keys(state.sites!.boroughView).forEach((b) => {
          if (b === "all") return;
          const v = state.sites!.boroughView[b];
          L.marker([v.lat, v.lon], {
            pane: "choro", interactive: false,
            icon: L.divIcon({ className: "", html: '<span class="boro-label">' + b + "</span>", iconSize: [0, 0] }),
          }).addTo(m);
        });
      }

      /* ---------- markers ----------
         Schools wear their status (delivering pulses; in talks and planned
         never do). Fridges get their own square mark. */
      function pinFor(place: Place, coords: SiteCoords): Leaflet.Marker {
        const fridge = "kind" in place && place.kind === "receiving";
        const live = !fridge && place.status === "active";
        const label = fridge ? "Community fridge" : (statusOf[place.status] || place.status);
        const icon = L.divIcon({
          className: "",
          html:
            '<span class="pin-wrap' + (live && !reduced ? " pin-live" : "") + '">' +
              '<span class="pin-dot ' + (fridge ? "pin-fridge" : "pin-" + place.status) + '"></span>' +
              '<span class="pin-text">' + label + "</span>" +
            "</span>",
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });
        const mk = L.marker([coords.lat, coords.lon], {
          pane: "pins", icon, keyboard: true,
          alt: place.name + ", " + place.borough + ", " + label,
          title: place.name,
        });
        const link = fridge
          ? SITES.filter((s) => s.dropoff === place.name).map((s) => s.name)
          : ((place as Site).dropoff ? [(place as Site).dropoff as string] : []);
        mk.bindPopup(
          "<strong>" + place.name + "</strong>" +
          '<span class="pop-line">' + place.borough + "</span>" +
          '<span class="pop-line">' + label + "</span>" +
          (link.length ? '<span class="pop-line">' + (fridge ? "Food from " : "Delivers to ") + link.join(", ") + "</span>" : "") +
          (coords.precision === "borough" ? '<span class="pop-note">Exact location not published; pin is borough-level.</span>' : ""),
          { className: "map-pop-leaflet", closeButton: true },
        );
        return mk;
      }

      function placesForMap(): Place[] {
        const all: Place[] = [...SITES, ...RECEIVING_SITES];
        return all.filter((p) => matchesSiteState(p));
      }
      function coordsFor(name: string): SiteCoords | null {
        return state.sites!.sites.find((s) => s.name === name) || null;
      }

      /* Declutter: the status label is what gets hidden, per pair, measured
         in screen pixels at the current zoom and re-run whenever the view
         moves. The pin, its shape and its popup always stay. */
      const LABEL_PAD = 92, LABEL_H = 20;
      function declutterLabels() {
        const boxes: { x: number; y: number; w: number; h: number }[] = [];
        state.markers.forEach(({ m: mk }) => {
          const el = mk.getElement();
          if (!el) return;
          if (!el.querySelector(".pin-text")) return;
          const pt = m.latLngToContainerPoint(mk.getLatLng());
          const box = { x: pt.x, y: pt.y, w: LABEL_PAD, h: LABEL_H };
          const clash = boxes.some((b) => Math.abs(b.x - box.x) < (b.w + box.w) / 2 && Math.abs(b.y - box.y) < b.h);
          el.classList.toggle("pin-muted", clash);
          if (!clash) boxes.push(box);
        });
      }

      function drawMarkers() {
        state.markers.forEach(({ m: mk }) => m.removeLayer(mk));
        state.markers = [];
        placesForMap().forEach((p, i) => {
          const c = coordsFor(p.name);
          if (!c) return;
          const mk = pinFor(p, c);
          mk.addTo(m);
          state.markers.push({ m: mk, place: p });
          /* The pop-in sequence: markers arrive in turn rather than all at
             once. Under reduced motion they are simply there. */
          if (!reduced) {
            const elp = mk.getElement();
            if (elp) {
              elp.style.opacity = "0";
              const id = setTimeout(() => {
                timers.delete(id);
                elp.style.transition = "opacity 320ms ease, transform 320ms cubic-bezier(0.16,1,0.3,1)";
                elp.style.opacity = "1";
              }, 120 + i * 90);
              timers.add(id);
            }
          }
        });
        declutterLabels();
      }

      /* ---------- the projection, as a timeline ----------
         Everything below is a pure function of one number: the playhead, in
         ms. renderAt(t) rebuilds the whole projection state for any t, which
         is what makes pause, speed and scrubbing possible. */
      let clock = 0, speedX = 1, isPlaying = false, rafId = 0, lastFrame = 0;
      /* True while the map shows its resting "today" view; the first Play
         then starts the story from the top rather than from where it rests. */
      let atRest = false;

      const H = () => hud;   /* useRef objects are stable across renders */
      function say(text: string) { const c = H().caption.current; if (c && c.textContent !== text) c.textContent = text; }
      function setCount(el: HTMLElement | null, v: number) { if (el && el.textContent !== String(v)) el.textContent = String(v); }

      /* Centroids come from the geometry itself, ordered by need so the
         scenario spreads where the need is greatest. */
      let seedCache: { lat: number; lon: number; snap: number; borough: string }[] | null = null;
      function districtSeeds() {
        if (seedCache) return seedCache;
        const out: { lat: number; lon: number; snap: number; borough: string }[] = [];
        state.choro!.eachLayer((layer) => {
          const l = layer as DistrictLayer & Leaflet.Polygon;
          const p = l.feature.properties;
          if (p.snap === null) return;
          const c = l.getBounds().getCenter();
          out.push({ lat: c.lat, lon: c.lng, snap: p.snap, borough: p.borough });
        });
        out.sort((a, b) => b.snap - a.snap);
        seedCache = out;
        return out;
      }
      let rankedCache: DistrictLayer[] | null = null;
      function rankedDistricts() {
        if (rankedCache) return rankedCache;
        const r: DistrictLayer[] = [];
        state.choro!.eachLayer((l) => {
          const d = l as DistrictLayer;
          if (d.feature && d.feature.properties.snap !== null) r.push(d);
        });
        r.sort((a, b) => (b.feature.properties.snap as number) - (a.feature.properties.snap as number));
        rankedCache = r;
        return r;
      }

      /* ---------- idempotent layer sync ---------- */
      function syncSpotlight(idx: number) {
        const want = idx >= 0 && idx < TL.SPOT_N ? rankedDistricts()[idx] : null;
        if (state.spotlit === want) return;
        if (state.spotlit) { const prev = state.spotlit; state.spotlit = null; state.choro!.resetStyle(prev); }
        state.spotlit = want;
        if (want) {
          want.setStyle({ weight: 3, color: cssVar("--accent"), fillOpacity: 0.95 });
          want.bringToFront();
        }
      }

      /* Real routes only: each delivering school to the fridge it delivers
         to, revealed in the order the schools joined. n = how many show. */
      function syncRoutes(n: number) {
        const pairs = partners().filter((p) => p.dropoff && coordsFor(p.name) && coordsFor(p.dropoff));
        n = Math.max(0, Math.min(n, pairs.length));
        while (state.routes.length > n) m.removeLayer(state.routes.pop()!);
        while (state.routes.length < n) {
          const p = pairs[state.routes.length], a = coordsFor(p.name)!, b = coordsFor(p.dropoff!)!;
          const line = L.polyline([[a.lat, a.lon], [b.lat, b.lon]], {
            pane: "routes", color: cssVar("--brand"), weight: 3.5, opacity: 0.9, lineCap: "round",
            dashArray: "1 9", className: "route-line" + (reduced ? "" : " route-animate"),
          }).addTo(m);
          line.bindTooltip(p.name + " → " + p.dropoff, { sticky: true, className: "map-tip" });
          state.routes.push(line);
        }
      }

      /* Which pins are lit at each point of the story. Pins that haven't
         come up yet are dimmed rather than hidden, so the map never jumps. */
      function syncPins(lit: Record<string, 1> | null, focus: Record<string, 1> | null) {
        state.markers.forEach(({ m: mk, place }) => {
          const el = mk.getElement();
          if (!el) return;
          el.classList.toggle("pin-dim", !!lit && !lit[place.name]);
          el.classList.toggle("pin-focus", !!focus && !!focus[place.name]);
        });
      }

      /* Anonymous on purpose: inventing named schools that have not agreed
         to anything is the one thing the rest of this site refuses to do. */
      function syncSeeds(n: number) {
        const seeds = districtSeeds();
        n = Math.max(0, Math.min(n, seeds.length));
        while (state.seeds.length > n) m.removeLayer(state.seeds.pop()!);
        while (state.seeds.length < n) {
          const seed = seeds[state.seeds.length];
          const dot = L.circleMarker([seed.lat, seed.lon], {
            pane: "routes", radius: 4 + Math.min(9, seed.snap / 5), weight: 1.5,
            color: cssVar("--accent"), fillColor: cssVar("--accent"), fillOpacity: 0.3,
            className: "seed-dot",
          }).addTo(m);
          dot.bindTooltip("Illustrative school — not a real building", { sticky: true, className: "map-tip" });
          state.seeds.push(dot);
        }
      }

      /* ---------- the one render function ---------- */
      function renderAt(t: number) {
        const h = H();
        const seeds = districtSeeds();
        const part = partners();
        const talks = SITES.filter((s) => s.status === "conversation");
        const fridges = RECEIVING_SITES;

        let withData = 0, above30 = 0;
        state.geo!.features.forEach((f) => {
          if (f.properties.snap === null) return;
          withData++;
          if (f.properties.snap > 30) above30++;
        });

        let spotIdx = -1;
        if (t >= TL.SPOT_AT && t < TL.ACT2) spotIdx = Math.floor((t - TL.SPOT_AT) / TL.SPOT_EACH);
        syncSpotlight(spotIdx);

        /* Our story: step k (0-based) brings in partner k and its fridge;
           the step after the last partner brings in the schools in talks. */
        const step = t < TL.ACT2 ? -1 : Math.min(part.length, Math.floor((t - TL.ACT2) / TL.STEP));
        const story = t >= TL.ACT2 && t < TL.TODAY;
        const shown = step < 0 ? [] : part.slice(0, Math.min(step + 1, part.length));
        const shownFridges = fridges.filter((f) => shown.some((p) => p.dropoff === f.name));
        syncRoutes(t < TL.ACT2 ? 0 : t >= TL.TODAY ? part.length : shown.length);

        if (t < TL.ACT2) syncPins({}, null);                        // the need: every pin dimmed
        else if (story && step < part.length) {
          const p = part[step];
          const lit = namesOf([...shown, ...shownFridges]);
          const focus: Record<string, 1> = {}; focus[p.name] = 1; if (p.dropoff) focus[p.dropoff] = 1;
          syncPins(lit, focus);
        } else if (story) syncPins(namesOf([...part, ...fridges, ...talks]), namesOf(talks));
        else syncPins(null, null);                                  // today and beyond: all lit

        let nSeeds = 0;
        if (t >= TL.ACT3A) nSeeds = lerpCount(t, TL.ACT3A, TL.ACT3B, 0, SEED_STOPS[0]);
        if (t >= TL.ACT3B) nSeeds = lerpCount(t, TL.ACT3B, TL.ACT3C, SEED_STOPS[0], SEED_STOPS[1]);
        if (t >= TL.ACT3C) nSeeds = lerpCount(t, TL.ACT3C, TL.ACT4, SEED_STOPS[1], seeds.length);
        syncSeeds(nSeeds);

        if (h.mark.current) h.mark.current.hidden = t < TL.ACT3A;

        if (spotIdx >= 0 && spotIdx < TL.SPOT_N) {
          const sp = rankedDistricts()[spotIdx].feature.properties;
          say(sp.name + " — " + sp.snap + "% of residents on SNAP.");
        } else if (t < TL.ACT2) {
          say("New York City has " + withData + " community districts. In " + above30 + " of them, more than 30% of residents are on SNAP.");
        } else if (story && step === 0) {
          say("We started at " + part[0].name + (part[0].dropoff ? ", delivering to " + fridgeName(part[0].dropoff) + "." : "."));
        } else if (story && step < part.length) {
          const q = part[step], to = q.dropoff ? ", delivering to " + fridgeName(q.dropoff) + "." : ".";
          say(step === part.length - 1 ? "We've just added " + q.name + to : "Then " + q.name + " joined" + to);
        } else if (story) {
          say("Next, we're in talks with " + joinNames(talks) + ".");
        } else if (t < TL.ACT3A) {
          const boros: Record<string, 1> = {};
          fridges.forEach((f) => { boros[f.borough] = 1; });
          say("Today: " + part.length + " partner schools delivering to community fridges in " +
            joinNames(Object.keys(boros).map((b) => ({ name: b }))) +
            (talks.length ? ", and " + talks.length + (talks.length === 1 ? " more school in talks." : " more schools in talks.") : "."));
        } else if (t < TL.ACT3B) {
          say("If one school inspires the next: the pattern spreads to the districts where need is highest.");
        } else if (t < TL.ACT3C) {
          say("Every district above 20% reached — one school at a time.");
        } else if (t < TL.ACT4) {
          say("Citywide: a student-run recovery network on top of the need map, feeding food banks and community fridges in every borough.");
        } else {
          say("That's the idea. It grows one school, and one fridge, at a time.");
        }

        /* Counts: partner schools and fridges through our story; once the
           projection runs, schools (real plus illustrative) and boroughs. */
        const projecting = t >= TL.ACT3A;
        const nA = t < TL.ACT2 ? 0 : story ? shown.length : part.length;
        const nB = t < TL.ACT2 ? 0 : story ? shownFridges.length : fridges.length;
        if (h.schoolsLbl.current) h.schoolsLbl.current.textContent = projecting ? "schools" : nA === 1 ? "partner school" : "partner schools";
        if (h.boroughsLbl.current) h.boroughsLbl.current.textContent = projecting ? "boroughs" : nB === 1 ? "fridge" : "fridges";
        if (!projecting) {
          setCount(h.schools.current, nA);
          setCount(h.boroughs.current, nB);
        } else {
          const boroughs: Record<string, 1> = {};
          part.forEach((pl) => { boroughs[pl.borough] = 1; });
          for (let i = 0; i < nSeeds; i++) boroughs[seeds[i].borough] = 1;
          setCount(h.schools.current, part.length + nSeeds);
          setCount(h.boroughs.current, Object.keys(boroughs).length);
        }

        const scrub = h.scrub.current;
        if (scrub && +scrub.value !== Math.round(t)) scrub.value = String(Math.round(t));
        if (h.time.current) h.time.current.textContent = fmtTime(t) + " / " + fmtTime(TL.END);
        if (scrub) scrub.setAttribute("aria-valuetext", h.caption.current ? h.caption.current.textContent || "" : fmtTime(t));
      }

      /* ---------- transport ---------- */
      function seek(t: number) { clock = Math.max(0, Math.min(t, TL.END)); renderAt(clock); }
      function pause() {
        isPlaying = false;
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        setPlaying(false);
      }
      function play() {
        if (clock >= TL.END) clock = 0;
        isPlaying = true; setPlaying(true);
        lastFrame = performance.now();
        /* Reduced motion gets the finished state rather than a fast one. */
        if (reduced) { seek(TL.END); pause(); return; }
        const frame = (now: number) => {
          if (!isPlaying) return;
          clock += (now - lastFrame) * speedX;
          lastFrame = now;
          if (clock >= TL.END) { seek(TL.END); pause(); return; }
          renderAt(clock);
          rafId = requestAnimationFrame(frame);
        };
        frame(lastFrame);
      }
      cleanups.push(() => { isPlaying = false; if (rafId) cancelAnimationFrame(rafId); });
      function clearProjection() {
        pause();
        clock = 0;
        syncRoutes(0); syncSeeds(0); syncSpotlight(-1); syncPins(null, null);
        if (H().mark.current) H().mark.current!.hidden = true;
        renderAt(0);
      }

      /* ---------- view control ---------- */
      function flyToBorough(b: string) {
        const v = state.sites!.boroughView[b] || state.sites!.boroughView.all;
        if (!v) return;
        if (reduced) m.setView([v.lat, v.lon], v.zoom);
        else m.flyTo([v.lat, v.lon], v.zoom, { duration: 0.8 });
      }

      let ready = false;
      ctrlRef.current = {
        engage,
        /* Runs once the HUD and transport have rendered. */
        start() {
          if (ready || !state.geo) return;
          ready = true;
          /* The filter drives the map: one state, two views. */
          cleanups.push(onSiteState((s) => {
            clearProjection();
            drawMarkers();
            if (s.borough) flyToBorough(s.borough);
          }));
          /* No autoplay. The map opens on the real, sourced picture. Play
             tells the story from the start. */
          seek(TL.TODAY);
          atRest = true;
        },
        togglePlay() {
          if (!ready) return;
          if (!isPlaying && atRest) { atRest = false; clock = 0; }
          if (isPlaying) pause(); else play();
        },
        scrub(t) { if (!ready) return; atRest = false; pause(); seek(t); },
        setSpeed(x) { speedX = x; },
        setReduced(r) {
          reduced = r;
          if (!r) return;
          if (isPlaying) { seek(TL.END); pause(); }
          host.querySelectorAll(".pin-live").forEach((el) => el.classList.remove("pin-live"));
          state.routes.forEach((l) => l.getElement()?.classList.remove("route-animate"));
        },
      };
      if (pendingEngage.current) engage();

      /* ---------- load ---------- */
      try {
        const [geo, sites] = await Promise.all([
          fetch(GEO_URL, { signal: abort.signal }).then((r) => r.json() as Promise<GeoData>),
          fetch(SITES_URL, { signal: abort.signal }).then((r) => r.json() as Promise<SitesData>),
        ]);
        if (disposed) return;
        state.geo = geo;
        state.sites = sites;

        const v = sites.boroughView.all;
        m.setView([v.lat, v.lon], v.zoom);

        drawChoropleth();
        drawBoroughLabels();
        drawMarkers();
        setMeta(geo.meta);   /* legend + citation + HUD render; then start() */

        /* Re-colour on a theme switch: every colour above is read from a
           custom property, so the map follows the page. */
        const mo = new MutationObserver(() => {
          if (state.choro) state.choro.setStyle((f) => styleFor(f as unknown as { properties: DistrictProps }));
          state.routes.forEach((r) => r.setStyle({ color: cssVar("--brand") }));
        });
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
        cleanups.push(() => mo.disconnect());

        m.on("zoomend moveend", declutterLabels);
        host.setAttribute("data-ready", "true");
      } catch {
        if (disposed) return;
        host.innerHTML = '<p class="map-fallback">The map could not be loaded. ' +
          "The full school list, with each school’s status, is on the Getting started page.</p>";
        host.setAttribute("data-ready", "error");
        setGateHidden(true);
      }
    })().catch(() => { /* import failed after unmount */ });

    return () => {
      disposed = true;
      abort.abort();
      ctrlRef.current = null;
      cleanups.forEach((c) => c());
      if (map) { try { map.remove(); } catch { /* already torn down */ } }
      host.classList.remove("is-engaged");
      host.removeAttribute("data-ready");
    };
  }, []);

  /* The HUD exists once the data has loaded: start the timeline. */
  useEffect(() => { if (meta) ctrlRef.current?.start(); }, [meta]);
  useEffect(() => { ctrlRef.current?.setReduced(motionReduced); }, [motionReduced]);

  const legendItems: ReactNode[] = [];
  for (let i = 0; i <= BREAKS.length; i++) {
    const lo = i === 0 ? 0 : BREAKS[i - 1], hi = BREAKS[i];
    legendItems.push(
      <span className="lg-item" key={"r" + i}><span className="lg-sw" style={{ background: "var(--brand)", opacity: RAMP_OPACITY[i] }}></span>
        {hi === undefined ? lo + "% and over" : lo + "–" + hi + "%"}</span>,
    );
  }
  /* The legend belongs over the data it explains: once the data is in, it
     moves onto the map as a floating card. */
  const legend = meta ? (
    <div id="networkMapLegend" className="map-legend map-legend-card" aria-label={"Legend: " + meta.indicator}>
      <span className="lg-title">% on SNAP</span>
      {legendItems}
      <span className="lg-item"><span className="lg-sw lg-nodata"></span>no data</span>
      <span className="lg-sep" aria-hidden="true"></span><span className="lg-title">Sites</span>
      {/* Status key: the same pin marks the map draws, from SITE_STATUS. */}
      {SITE_STATUS.map((st) => (
        <span className="lg-item" key={st.key}><span className="lg-pin"><span className={"pin-dot pin-" + st.key}></span></span>{st.label}</span>
      ))}
      <span className="lg-item"><span className="lg-pin"><span className="pin-dot pin-fridge"></span></span>Community fridge</span>
    </div>
  ) : null;

  return (
    <>
      <div className="map-shell">
        <div id="networkMap" ref={hostRef} className="map-canvas" role="region"
          aria-label="Interactive map of New York City community districts, Stock The Block schools in NYC and Nassau County, and the community fridges they deliver to"
          tabIndex={0}>
        </div>
        <button type="button" className="map-gate" aria-label="Enable map panning and zooming" hidden={gateHidden}
          onClick={() => { if (ctrlRef.current) ctrlRef.current.engage(); else pendingEngage.current = true; }}>
          <span>Tap to explore the map and show streets</span>
        </button>
        {legend}
        {meta && (
          <>
            <div className="map-hud">
              <div className="hud-counts" aria-hidden="true">
                <span className="hud-stat"><b id="hudSchools" ref={hud.schools}>0</b><span id="hudSchoolsLbl" ref={hud.schoolsLbl}>partner schools</span></span>
                <span className="hud-stat"><b id="hudBoroughs" ref={hud.boroughs}>0</b><span id="hudBoroughsLbl" ref={hud.boroughsLbl}>fridges</span></span>
              </div>
              <p className="hud-caption" id="hudCaption" role="status" ref={hud.caption}></p>
            </div>
            {/* The disambiguation watermark lives inside the map frame, so it
                cannot be scrolled away from the thing it qualifies. */}
            <p className="map-watermark" id="projWatermark" hidden ref={hud.mark}>
              <strong>PROJECTION</strong> illustrative scenario — not a forecast, and no dot is a real school
            </p>
            <div className="map-playbar">
              <button type="button" className={"pb-btn pb-play" + (playing ? " is-playing" : "")} id="pbPlay"
                aria-label={playing ? "Pause the projection" : "Play the projection"}
                onClick={() => ctrlRef.current?.togglePlay()}>
                <span className="pb-icon" aria-hidden="true"></span></button>
              <input type="range" className="pb-scrub" id="pbScrub" min="0" max={TL.END} step="100" defaultValue="0"
                aria-label="Projection timeline" aria-valuetext="Start" ref={hud.scrub}
                onInput={(e) => ctrlRef.current?.scrub(+e.currentTarget.value)} />
              <span className="pb-time" id="pbTime" ref={hud.time}>0:00</span>
              <span className="pb-speeds" role="group" aria-label="Playback speed">
                {SPEEDS.map((x) => (
                  <button type="button" className="pb-rate" data-speed={x} key={x} aria-pressed={x === speed}
                    onClick={() => { setSpeed(x); ctrlRef.current?.setSpeed(x); }}>{x}×</button>
                ))}
              </span>
            </div>
          </>
        )}
      </div>

      {!meta && <div id="networkMapLegend" className="map-legend"></div>}

      {summary}

      <details className="map-about">
        <summary>About this map</summary>
        <p>The shading and the school pins are real. The spread you see when you press play is a “what if”: it shows
          what a student-run network could look like across the city, not anything that has happened. None of the pale
          dots is a real school.</p>
        <p>Shading shows the percent of residents getting SNAP in each community district, from NYC Council Data Team
          analysis of NYC Human Resources Administration and NYC Department of City Planning data, September 2025. It is
          not a map of where we operate.</p>
        <p className="cite" id="networkMapCite">{meta
          ? meta.indicator + " (" + meta.geography_level + "). Source: " + meta.indicator_source + ". Vintage: " +
            meta.indicator_vintage + ". Boundaries: NYC Department of City Planning via NYC Open Data."
          : ""}</p>
        <p className="cite">School pins are placed from public campus addresses and have not been checked against a
          geocoder; run <code>tools/geocode.mjs</code> to regenerate them from a live service. The Brooklyn community
          fridge’s exact location is not published yet, so its pin is borough-level. New Hyde Park Memorial High School is
          in Nassau County, outside the city, so its pin sits east of the shaded districts. Street map © OpenStreetMap
          contributors.</p>
      </details>
    </>
  );
}
