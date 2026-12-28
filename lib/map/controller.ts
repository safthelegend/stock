import { RECEIVING_SITES, SITES, type ReceivingSite, type Site } from "@/lib/data/sites";
import { isReduced } from "@/lib/stb/motion";
import { matchesSiteState, onSiteState } from "@/lib/stb/siteState";
import type * as Leaflet from "leaflet";
import type { Dispatch, RefObject, SetStateAction } from "react";
import {
  GEO_URL,
  SEED_STOPS,
  SITES_URL,
  TILES,
  TILE_ATTR,
  TL,
  classOf,
  deliversTo,
  fmtTime,
  joinNames,
  lerpCount,
  namesOf,
  partners,
  statusOf,
  type Controller,
  type DistrictLayer,
  type DistrictProps,
  type GeoData,
  type GeoMeta,
  type Place,
  type SiteCoords,
  type SitesData,
} from "./model";

function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
interface MapOptions {
  host: HTMLDivElement;
  hud: Record<
    "caption" | "schools" | "boroughs" | "schoolsLbl" | "boroughsLbl" | "mark" | "time",
    RefObject<HTMLElement | null>
  > & { scrub: RefObject<HTMLInputElement | null> };
  ctrlRef: RefObject<Controller | null>;
  pendingEngage: RefObject<boolean>;
  setMeta: Dispatch<SetStateAction<GeoMeta | null>>;
  setGateHidden: Dispatch<SetStateAction<boolean>>;
  setPlaying: Dispatch<SetStateAction<boolean>>;
}

const SITE_TYPE: Record<ReceivingSite["type"], string> = {
  fridge: "Community fridge",
  pantry: "Food pantry",
  "food bank": "Food bank",
};
/** "Midwood High School" -> "Midwood": what fits on a map. */
function shortName(name: string): string {
  return name
    .replace(/ High School of Science$/, " Science")
    .replace(/ (Memorial )?High School.*$/, "")
    .replace(/ Community (Fridge|Center).*$/, "")
    .replace(/^Benjamin N\. /, "")
    .replace(/^William Cullen /, "")
    .replace(/ Schools$/, "");
}

export function mountNetworkMap({
  host,
  hud,
  ctrlRef,
  pendingEngage,
  setMeta,
  setGateHidden,
  setPlaying,
}: MapOptions) {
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
      minZoom: 9,
      maxZoom: 17,
      zoomSnap: 0.1,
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
    const loadTiles = () => {
      if (!m.hasLayer(tiles)) tiles.addTo(m);
    };
    const listen = (type: string, fn: EventListener, opts?: AddEventListenerOptions) => {
      host.addEventListener(type, fn, opts);
      cleanups.push(() => host.removeEventListener(type, fn, opts));
    };
    listen("pointerdown", loadTiles, { once: true });

    /* Panes keep the draw order stable no matter what order things load in. */
    m.createPane("choro").style.zIndex = "400";
    m.createPane("names").style.zIndex = "440";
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
    listen("mouseleave", () => {
      m.scrollWheelZoom.disable();
    });
    listen("mouseenter", () => {
      if (host.classList.contains("is-engaged")) m.scrollWheelZoom.enable();
    });

    /* ---------- choropleth ---------- */
    function styleFor(feature?: {
      properties: DistrictProps;
    }): Leaflet.PathOptions & { pane: string } {
      const c = classOf(feature?.properties.snap);
      return {
        pane: "choro",
        color: cssVar("--map-edge") || "#888",
        weight: 1.5,
        dashArray: c < 0 ? "4 3" : undefined,
        fillColor: cssVar(c < 0 ? "--map-none" : "--ramp-" + c),
        fillOpacity: 1,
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
          layer.bindTooltip("<strong>" + p.name + "</strong><br>" + p.borough + "<br>" + val, {
            sticky: true,
            className: "map-tip",
          });
          /* A district lifts under the cursor: brighter edge, brought to
               the front so its outline is never clipped by a neighbour. */
          layer.on("mouseover", () => {
            if (state.spotlit === path) return;
            path.setStyle({
              weight: 2.5,
              color: cssVar("--accent"),
            });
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
          pane: "names",
          interactive: false,
          icon: L.divIcon({
            className: "",
            html: '<span class="boro-label">' + b + "</span>",
            iconSize: [0, 0],
          }),
        }).addTo(m);
      });
    }

    /* ---------- markers ----------
         Schools wear their status (delivering pulses; in talks and planned
         never do). Fridges get their own square mark. */
    function pinFor(place: Place, coords: SiteCoords): Leaflet.Marker {
      const fridge = "kind" in place && place.kind === "receiving";
      const live = !fridge && place.status === "active";
      const label = fridge
        ? SITE_TYPE["type" in place ? place.type : "fridge"]
        : statusOf[place.status] || place.status;
      const icon = L.divIcon({
        className: "",
        html:
          '<span class="pin-wrap' +
          (live && !reduced ? " pin-live" : "") +
          '">' +
          '<span class="pin-dot ' +
          (fridge ? "pin-fridge" : "pin-" + place.status) +
          '"></span>' +
          '<span class="pin-text">' +
          shortName(place.name) +
          "</span>" +
          "</span>",
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });
      const mk = L.marker([coords.lat, coords.lon], {
        pane: "pins",
        icon,
        keyboard: true,
        alt: place.name + ", " + place.borough + ", " + label,
        title: place.name,
      });
      const link = fridge
        ? SITES.filter((s) => s.dropoffs?.includes(place.name)).map((s) => s.name)
        : (place as Site).dropoffs || [];
      mk.bindPopup(
        "<strong>" +
          place.name +
          "</strong>" +
          '<span class="pop-line">' +
          place.borough +
          "</span>" +
          '<span class="pop-line">' +
          label +
          "</span>" +
          (link.length
            ? '<span class="pop-line">' +
              (fridge ? "Food from " : "Delivers to ") +
              link.join(", ") +
              "</span>"
            : "") +
          (coords.precision === "borough"
            ? '<span class="pop-note">Exact location not published; pin is borough-level.</span>'
            : ""),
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

    /* Declutter: a name that would run into one already placed, or over a
         pin, is hidden, measured in screen pixels at the current zoom and
         re-run whenever the view moves. The pin and its popup always stay. */
    const LABEL_H = 22;
    function declutterLabels() {
      const boxes: { x: number; y: number; w: number; h: number }[] = [];
      const pins = state.markers.map(({ m: mk }) => m.latLngToContainerPoint(mk.getLatLng()));
      state.markers.forEach(({ m: mk }) => {
        const el = mk.getElement();
        if (!el) return;
        const text = el.querySelector<HTMLElement>(".pin-text");
        if (!text) return;
        const pt = m.latLngToContainerPoint(mk.getLatLng());
        const w = text.offsetWidth || 90;
        const box = { x: pt.x + 14 + w / 2, y: pt.y, w: w + 8, h: LABEL_H };
        const clash =
          box.x + w / 2 > m.getSize().x - 6 ||
          boxes.some(
            (b) => Math.abs(b.x - box.x) < (b.w + box.w) / 2 && Math.abs(b.y - box.y) < b.h,
          ) ||
          pins.some(
            (p) =>
              p !== pt &&
              Math.abs(p.x - box.x) < w / 2 + 10 &&
              Math.abs(p.y - box.y) < 19 &&
              Math.hypot(p.x - pt.x, p.y - pt.y) > 1,
          );
        el.classList.toggle("pin-muted", clash);
        if (!clash) boxes.push(box);
      });
      /* A borough's name gives way to anything on top of it. */
      host!.querySelectorAll<HTMLElement>(".boro-label").forEach((b) => {
        const r = b.getBoundingClientRect(),
          h = host!.getBoundingClientRect(),
          x = r.left - h.left + r.width / 2,
          y = r.top - h.top + r.height / 2;
        const hit =
          pins.some((p) => Math.abs(p.x - x) < r.width / 2 + 10 && Math.abs(p.y - y) < 20) ||
          boxes.some((o) => Math.abs(o.x - x) < (o.w + r.width) / 2 && Math.abs(o.y - y) < 21);
        b.style.visibility = hit ? "hidden" : "";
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
            const id = setTimeout(
              () => {
                timers.delete(id);
                elp.style.transition =
                  "opacity 320ms ease, transform 320ms cubic-bezier(0.16,1,0.3,1)";
                elp.style.opacity = "1";
              },
              120 + i * 90,
            );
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
    let clock = 0,
      isPlaying = false,
      rafId = 0,
      lastFrame = 0;
    /* True while the map shows its resting "today" view; the first Play
         then starts the story from the top rather than from where it rests. */
    let atRest = false;

    const H = () => hud; /* useRef objects are stable across renders */
    function say(text: string) {
      const c = H().caption.current;
      if (c && c.textContent !== text) c.textContent = text;
    }
    function setCount(el: HTMLElement | null, v: number) {
      if (el && el.textContent !== String(v)) el.textContent = String(v);
    }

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
      r.sort(
        (a, b) => (b.feature.properties.snap as number) - (a.feature.properties.snap as number),
      );
      rankedCache = r;
      return r;
    }

    /* ---------- idempotent layer sync ---------- */
    function syncSpotlight(idx: number) {
      const want = idx >= 0 && idx < TL.SPOT_N ? rankedDistricts()[idx] : null;
      if (state.spotlit === want) return;
      if (state.spotlit) {
        const prev = state.spotlit;
        state.spotlit = null;
        state.choro!.resetStyle(prev);
      }
      state.spotlit = want;
      if (want) {
        want.setStyle({ weight: 3, color: cssVar("--accent"), fillOpacity: 1 });
        want.bringToFront();
      }
    }

    /* Real routes only: each delivering school to the fridges it delivers
         to, revealed in the order the schools joined. n = how many schools. */
    function syncRoutes(n: number) {
      const pairs = partners()
        .slice(0, n)
        .flatMap((p) => (p.dropoffs || []).map((to) => [p.name, to]))
        .filter(([from, to]) => coordsFor(from) && coordsFor(to));
      while (state.routes.length > pairs.length) m.removeLayer(state.routes.pop()!);
      while (state.routes.length < pairs.length) {
        const [from, to] = pairs[state.routes.length],
          a = coordsFor(from)!,
          b = coordsFor(to)!;
        const line = L.polyline(
          [
            [a.lat, a.lon],
            [b.lat, b.lon],
          ],
          {
            pane: "routes",
            color: cssVar("--brand"),
            weight: 3.5,
            opacity: 0.9,
            lineCap: "round",
            dashArray: "1 9",
            className: "route-line" + (reduced ? "" : " route-animate"),
          },
        ).addTo(m);
        line.bindTooltip(from + " → " + to, { sticky: true, className: "map-tip" });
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
          pane: "routes",
          radius: 4 + Math.min(9, seed.snap / 5),
          weight: 1.5,
          color: cssVar("--accent"),
          fillColor: cssVar("--accent"),
          fillOpacity: 0.3,
          className: "seed-dot",
        }).addTo(m);
        dot.bindTooltip("Illustrative school — not a real building", {
          sticky: true,
          className: "map-tip",
        });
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

      let withData = 0,
        above30 = 0;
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
      const shownFridges = fridges.filter((f) => shown.some((p) => p.dropoffs?.includes(f.name)));
      syncRoutes(t < TL.ACT2 ? 0 : t >= TL.TODAY ? part.length : shown.length);

      if (t < TL.ACT2)
        syncPins({}, null); // the need: every pin dimmed
      else if (story && step < part.length) {
        const p = part[step];
        const lit = namesOf([...shown, ...shownFridges]);
        const focus: Record<string, 1> = {};
        focus[p.name] = 1;
        p.dropoffs?.forEach((to) => {
          focus[to] = 1;
        });
        syncPins(lit, focus);
      } else if (story) syncPins(namesOf([...part, ...fridges, ...talks]), namesOf(talks));
      else syncPins(null, null); // today and beyond: all lit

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
        say(
          "New York City has " +
            withData +
            " community districts. In " +
            above30 +
            " of them, more than 30% of residents are on SNAP.",
        );
      } else if (story && step === 0) {
        say("We started at " + part[0].name + deliversTo(part[0]) + ".");
      } else if (story && step < part.length) {
        const q = part[step],
          to = deliversTo(q) + ".";
        say(
          step === part.length - 1
            ? "We've just added " + q.name + to
            : "Then " + q.name + " joined" + to,
        );
      } else if (story) {
        say("Next, we're in talks with " + joinNames(talks) + ".");
      } else if (t < TL.ACT3A) {
        const boros: Record<string, 1> = {};
        fridges.forEach((f) => {
          boros[f.borough] = 1;
        });
        say(
          "Today: " +
            part.length +
            " partner schools delivering to community fridges and food banks in " +
            joinNames(Object.keys(boros).map((b) => ({ name: b }))) +
            (talks.length
              ? ", and " +
                talks.length +
                (talks.length === 1 ? " more school in talks." : " more schools in talks.")
              : "."),
        );
      } else if (t < TL.ACT3B) {
        say(
          "If one school inspires the next: the pattern spreads to the districts where need is highest.",
        );
      } else if (t < TL.ACT3C) {
        say("Every district above 20% reached — one school at a time.");
      } else if (t < TL.ACT4) {
        say(
          "Citywide: a student-run recovery network on top of the need map, feeding food banks and community fridges in every borough.",
        );
      } else {
        say("That's the idea. It grows one school, and one fridge, at a time.");
      }

      /* Counts: partner schools and fridges through our story; once the
           projection runs, schools (real plus illustrative) and boroughs. */
      const projecting = t >= TL.ACT3A;
      const nA = t < TL.ACT2 ? 0 : story ? shown.length : part.length;
      const nB = t < TL.ACT2 ? 0 : story ? shownFridges.length : fridges.length;
      if (h.schoolsLbl.current)
        h.schoolsLbl.current.textContent = projecting
          ? "schools"
          : nA === 1
            ? "partner school"
            : "partner schools";
      if (h.boroughsLbl.current)
        h.boroughsLbl.current.textContent = projecting
          ? "boroughs"
          : nB === 1
            ? "drop-off"
            : "drop-offs";
      if (!projecting) {
        setCount(h.schools.current, nA);
        setCount(h.boroughs.current, nB);
      } else {
        const boroughs: Record<string, 1> = {};
        part.forEach((pl) => {
          boroughs[pl.borough] = 1;
        });
        for (let i = 0; i < nSeeds; i++) boroughs[seeds[i].borough] = 1;
        setCount(h.schools.current, part.length + nSeeds);
        setCount(h.boroughs.current, Object.keys(boroughs).length);
      }

      const scrub = h.scrub.current;
      if (scrub && +scrub.value !== Math.round(t)) scrub.value = String(Math.round(t));
      if (h.time.current) h.time.current.textContent = fmtTime(t) + " / " + fmtTime(TL.END);
      if (scrub)
        scrub.setAttribute(
          "aria-valuetext",
          h.caption.current ? h.caption.current.textContent || "" : fmtTime(t),
        );
    }

    /* ---------- transport ---------- */
    function seek(t: number) {
      clock = Math.max(0, Math.min(t, TL.END));
      renderAt(clock);
    }
    function pause() {
      isPlaying = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      setPlaying(false);
    }
    function play() {
      if (clock >= TL.END) clock = 0;
      isPlaying = true;
      setPlaying(true);
      lastFrame = performance.now();
      /* Reduced motion gets the finished state rather than a fast one. */
      if (reduced) {
        seek(TL.END);
        pause();
        return;
      }
      const frame = (now: number) => {
        if (!isPlaying) return;
        clock += now - lastFrame;
        lastFrame = now;
        if (clock >= TL.END) {
          seek(TL.END);
          pause();
          return;
        }
        renderAt(clock);
        rafId = requestAnimationFrame(frame);
      };
      frame(lastFrame);
    }
    cleanups.push(() => {
      isPlaying = false;
      if (rafId) cancelAnimationFrame(rafId);
    });
    function clearProjection() {
      pause();
      clock = 0;
      syncRoutes(0);
      syncSeeds(0);
      syncSpotlight(-1);
      syncPins(null, null);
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
        cleanups.push(
          onSiteState((s) => {
            clearProjection();
            drawMarkers();
            if (s.borough) flyToBorough(s.borough);
          }),
        );
        /* No autoplay. The map opens on the real, sourced picture. Play
             tells the story from the start. */
        seek(TL.TODAY);
        atRest = true;
      },
      togglePlay() {
        if (!ready) return;
        if (!isPlaying && atRest) {
          atRest = false;
          clock = 0;
        }
        if (isPlaying) pause();
        else play();
      },
      scrub(t) {
        if (!ready) return;
        atRest = false;
        pause();
        seek(t);
      },
      setReduced(r) {
        reduced = r;
        if (!r) return;
        if (isPlaying) {
          seek(TL.END);
          pause();
        }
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
      /* A wide map has room to stand closer to the city. */
      m.setView([v.lat, v.lon], v.zoom + (host.clientWidth > 700 ? 0.45 : 0));

      drawChoropleth();
      drawBoroughLabels();
      drawMarkers();
      setMeta(geo.meta); /* legend + citation + HUD render; then start() */

      /* Re-colour on a theme switch: every colour above is read from a
           custom property, so the map follows the page. */
      const mo = new MutationObserver(() => {
        if (state.choro)
          state.choro.setStyle((f) => styleFor(f as unknown as { properties: DistrictProps }));
        state.routes.forEach((r) => r.setStyle({ color: cssVar("--brand") }));
      });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      cleanups.push(() => mo.disconnect());

      m.on("zoomend moveend", declutterLabels);
      host.setAttribute("data-ready", "true");
    } catch {
      if (disposed) return;
      host.innerHTML =
        '<p class="map-fallback">The map could not be loaded. ' +
        "The full school list, with each school’s status, is on the Getting started page.</p>";
      host.setAttribute("data-ready", "error");
      setGateHidden(true);
    }
  })().catch(() => {
    /* import failed after unmount */
  });

  return () => {
    disposed = true;
    abort.abort();
    ctrlRef.current = null;
    cleanups.forEach((c) => c());
    if (map) {
      try {
        map.remove();
      } catch {
        /* already torn down */
      }
    }
    host.classList.remove("is-engaged");
    host.removeAttribute("data-ready");
  };
}
