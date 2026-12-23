import { isReduced } from "@/lib/stb/motion";
import { lineBadge } from "@/lib/transit/lines";
import type * as Leaflet from "leaflet";
import { GEO_URL, TILES, TILE_ATTR } from "./model";

/* A map of places, and the way between them: the fridge finder and the
   portal's directions. (The home page's story map is lib/map/controller.ts.)

   It draws plain district shapes first. The street background comes from
   OpenStreetMap, which sees the visitor's IP address, so the page decides when
   it loads (see the privacy page). A page scroll is never hijacked: the map
   takes the wheel, or a finger's drag, only after a click or tap on it. */

type Point = [number, number];
interface MapPin {
  id: string;
  lat: number;
  lon: number;
  label: string;
  kind: "fridge" | "school" | "you" | "stop";
  tone?: string;
  /** writes the label on the map, after these lines' badges */
  tag?: string[];
  /** a stop's ring */
  color?: string;
}
interface MapLine {
  kind: "walk" | "ride";
  points: Point[];
  color?: string;
  /** the stops along a ride */
  calls?: Point[];
}
export interface MapView {
  pins: MapPin[];
  lines?: MapLine[];
  /** ids to frame; everything when left out */
  frame?: string[];
  /** the one line to look at: zoomed to, with the others stepping back */
  focus?: number | null;
}
export interface PlacesMap {
  show(view: MapView): void;
  select(id: string | null): void;
  /** Loads the streets. `engaged`: the visitor asked, so the map may move. */
  streets(engaged: boolean): void;
  destroy(): void;
}

const ART: Record<MapPin["kind"], string> = {
  fridge:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="3" width="12" height="18" rx="2.5"/><path d="M6 10h12M9 6v1.5M9 13v3"/></svg>',
  school:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2.5 9.5 9.5-5 9.5 5-9.5 5-9.5-5Z"/><path d="M6.5 12v4.2c3 2.3 8 2.3 11 0V12"/></svg>',
  you: "",
  stop: "",
};
const SIZE: Record<MapPin["kind"], number> = { fridge: 34, school: 34, you: 20, stop: 16 };
/** Where a name can go: beside its pin, or above or below it, slid along. */
const SPOTS: [side: string, slide: number][] = [
  ["right", 0],
  ["left", 0],
  ...[0, -35, 35, -70, 70, -105, 105].flatMap((slide): [string, number][] => [
    ["top", slide],
    ["bottom", slide],
  ]),
];

function tagFor(pin: MapPin): HTMLElement {
  const el = document.createElement("span");
  const minor = pin.kind !== "fridge" && !pin.tag?.length;
  el.className = "pm-tag" + (minor ? " is-minor" : "");
  el.setAttribute("aria-hidden", "true"); // the list beside the map says it all
  (pin.tag || []).forEach((id) => {
    const b = document.createElement("span"),
      { className, style } = lineBadge(id);
    b.className = className;
    if (style) Object.assign(b.style, style);
    b.textContent = id;
    el.append(b);
  });
  el.append(pin.label);
  return el;
}

export function mountPlacesMap(
  host: HTMLElement,
  { onSelect }: { onSelect?: (id: string) => void } = {},
): PlacesMap {
  const abort = new AbortController();
  const coarse = matchMedia("(pointer: coarse)").matches;
  let disposed = false,
    map: Leaflet.Map | null = null,
    L: typeof Leaflet | null = null,
    view: MapView | null = null,
    chosen: string | null = null,
    wantStreets: "no" | "shown" | "engaged" = "no",
    tiles: Leaflet.TileLayer | null = null,
    layer: Leaflet.LayerGroup | null = null,
    moved = false, // by the visitor, so a resize leaves it where they put it
    tags: HTMLElement[] = [];
  const markers = new Map<string, Leaflet.Marker>();

  function frame(animate = false) {
    if (!L || !map || !view) return;
    const lines = view.lines || [],
      one = view.focus != null ? lines[view.focus] : undefined;
    const at: Point[] = one
      ? one.points
      : [
          ...view.pins
            .filter((p) => !view!.frame || view!.frame.includes(p.id))
            .map((p): Point => [p.lat, p.lon]),
          ...lines.flatMap((l) => l.points),
        ];
    if (!at.length) return;
    map.fitBounds(L.latLngBounds(at), {
      padding: [44, 44],
      maxZoom: one ? 17 : lines.length ? 16 : 15,
      animate: animate && !isReduced(),
    });
    moved = false;
  }

  function drawLine(l: MapLine, dim: boolean) {
    const cls = (name: string) => "pm-line " + name + (dim ? " is-dim" : "");
    const add = (options: Leaflet.PolylineOptions) =>
      L!.polyline(l.points, { interactive: false, lineJoin: "round", ...options }).addTo(layer!);
    add({ className: cls("pm-case"), weight: l.kind === "walk" ? 9 : 11 });
    if (l.kind === "walk") {
      add({ className: cls("pm-walk"), weight: 6, lineCap: "round", dashArray: "0.1 10" });
      return;
    }
    add({ className: cls("pm-ride"), weight: 6, color: l.color });
    (l.calls || []).slice(1, -1).forEach((at) =>
      L!
        .circleMarker(at, {
          className: cls("pm-call"),
          radius: 3.5,
          weight: 2,
          color: l.color,
          fillOpacity: 1,
          interactive: false,
        })
        .addTo(layer!),
    );
  }

  function draw(animate = false) {
    if (!L || !map || !layer || !view) return;
    layer.clearLayers();
    markers.clear();
    tags = [];
    const focus = view.focus ?? null;
    (view.lines || []).forEach((l, i) => drawLine(l, focus !== null && focus !== i));
    view.pins.forEach((p) => {
      const html = document.createElement("div");
      html.innerHTML = ART[p.kind]; // fixed drawings from this file
      if (p.tag) {
        const tag = tagFor(p);
        html.append(tag);
        tags.push(tag);
      }
      const size = SIZE[p.kind],
        live = p.kind === "fridge" && !!onSelect;
      const marker = L!.marker([p.lat, p.lon], {
        icon: L!.divIcon({
          className: "pm-pin pm-" + p.kind + (p.tone ? " is-" + p.tone : ""),
          html,
          iconSize: [size, size],
        }),
        title: p.label,
        alt: p.label,
        interactive: live,
        keyboard: live,
        zIndexOffset: p.kind === "you" ? 500 : p.kind === "stop" ? -200 : 0,
      });
      marker.on("click", () => onSelect?.(p.id));
      marker.addTo(layer!);
      if (p.color) marker.getElement()!.style.borderColor = p.color;
      markers.set(p.id, marker);
    });
    // First pick of the space goes to where you board, then the fridge.
    const rank = (t: HTMLElement) =>
      t.classList.contains("is-minor") ? 2 : t.querySelector(".ln") ? 0 : 1;
    tags.sort((a, b) => rank(a) - rank(b));
    frame(animate);
    mark();
    placeTags();
  }

  /* Each name goes on whichever side of its pin is free and covers the least
     of the route. One that fits nowhere waits until there's room: zooming in
     makes some. A small map names only the boarding stops and the fridge. */
  function placeTags() {
    if (!map || !tags.length) return;
    const box = host.getBoundingClientRect(),
      small = box.width < 420;
    const route = (view?.lines || []).flatMap((l) => {
      const at = l.points.map((p) => map!.latLngToContainerPoint(p));
      return at.slice(1).flatMap((b, i) => {
        const a = at[i],
          n = Math.min(60, Math.ceil(a.distanceTo(b) / 6));
        return Array.from({ length: n }, (_, k) => ({
          x: box.left + a.x + ((b.x - a.x) * k) / n,
          y: box.top + a.y + ((b.y - a.y) * k) / n,
        }));
      });
    });
    const covers = (r: DOMRect) =>
      route.filter((p) => p.x > r.left && p.x < r.right && p.y > r.top && p.y < r.bottom).length;
    const taken = [
      ...host.querySelectorAll(".pm-pin, .leaflet-control"),
      ...(host.parentElement?.querySelectorAll(".pm-gate") || []),
    ].map((e) => e.getBoundingClientRect());
    const clash = (a: DOMRect) =>
      a.left < box.left + 4 ||
      a.right > box.right - 4 ||
      a.top < box.top + 4 ||
      a.bottom > box.bottom - 4 ||
      taken.some(
        (b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top,
      );
    tags.forEach((tag) => {
      tag.classList.remove("is-out");
      const put = ([side, slide]: (typeof SPOTS)[number]) => {
        tag.dataset.side = side;
        tag.style.setProperty("--slide", slide + "px");
        return tag.getBoundingClientRect();
      };
      let best: { spot: (typeof SPOTS)[number]; hides: number } | null = null;
      for (const spot of small && tag.classList.contains("is-minor") ? [] : SPOTS) {
        const rect = put(spot);
        if (clash(rect)) continue;
        const hides = covers(rect);
        if (!best || hides < best.hides) best = { spot, hides };
        if (!hides) break;
      }
      if (best) {
        taken.push(put(best.spot));
      } else tag.classList.add("is-out");
    });
  }

  function mark() {
    markers.forEach((m, id) => {
      if (!onSelect) return;
      m.getElement()?.classList.toggle("is-on", id === chosen);
      m.setZIndexOffset(id === chosen ? 900 : 0);
    });
  }

  function engage() {
    if (!map || !tiles) return;
    map.dragging.enable();
    map.scrollWheelZoom.enable();
  }
  function streets(engaged: boolean) {
    if (wantStreets !== "engaged") wantStreets = engaged ? "engaged" : "shown";
    if (!L || !map) return;
    if (!tiles) {
      tiles = L.tileLayer(TILES, { attribution: TILE_ATTR, maxZoom: 18 }).addTo(map);
      map.touchZoom.enable();
      map.doubleClickZoom.enable();
      if (!coarse) map.dragging.enable();
      placeTags(); // the map's credit line just got longer
    }
    if (engaged) engage();
  }

  (async () => {
    const mod = await import("leaflet");
    if (disposed) return;
    L = ((mod as unknown as { default?: typeof Leaflet }).default ?? mod) as typeof Leaflet;
    map = L.map(host, {
      zoomControl: false,
      minZoom: 9,
      maxZoom: 18,
      dragging: false,
      touchZoom: false,
      doubleClickZoom: false,
      scrollWheelZoom: false,
      zoomSnap: 0.5,
    }).setView([40.7, -73.94], 11);
    L.control.zoom({ position: "bottomright" }).addTo(map);
    map.createPane("land").style.zIndex = "150"; // under the street tiles
    layer = L.layerGroup().addTo(map);
    const { signal } = abort;
    host.addEventListener("click", engage, { signal });
    host.addEventListener("mouseleave", () => map?.scrollWheelZoom.disable(), { signal });
    map.on("dragstart", () => {
      moved = true;
    });
    map.on("moveend", placeTags);
    draw();
    if (wantStreets !== "no") streets(wantStreets === "engaged");
    document.fonts?.ready.then(() => {
      if (!disposed) placeTags();
    });
    const resized = new ResizeObserver(() => {
      map?.invalidateSize({ animate: false });
      if (!moved) frame();
      placeTags();
    });
    resized.observe(host);
    signal.addEventListener("abort", () => resized.disconnect());
    const r = await fetch(GEO_URL, { signal });
    if (!r.ok) return;
    const land = await r.json();
    if (disposed || !map) return;
    L.geoJSON(land, {
      pane: "land",
      interactive: false,
      style: { className: "pm-land" },
    }).addTo(map);
  })().catch((err) => {
    if (!disposed) console.warn("Map:", err?.message || err);
  });

  return {
    show(next) {
      const same = view?.lines === next.lines && view?.pins === next.pins;
      view = next;
      draw(same);
    },
    select(id) {
      chosen = id;
      mark();
      const pin = id && view?.pins.find((p) => p.id === id);
      if (!pin || !map) return;
      map.setView([pin.lat, pin.lon], Math.max(map.getZoom(), 14));
      moved = true;
    },
    streets,
    destroy() {
      disposed = true;
      abort.abort();
      map?.remove();
      map = null;
    },
  };
}
