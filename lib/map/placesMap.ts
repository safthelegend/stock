import type * as Leaflet from "leaflet";
import { GEO_URL, TILES, TILE_ATTR } from "./model";

/* A small map of places, used by the fridge finder and the portal's
   directions. (The home page's story map is lib/map/controller.ts.)

   Like that one, it draws plain district shapes first. The street background
   comes from OpenStreetMap, which sees the visitor's IP address, so it loads
   only once the visitor asks for it (see the privacy page). Until then the
   map also leaves scrolling and dragging to the page. */

interface MapPin {
  id: string;
  lat: number;
  lon: number;
  label: string;
  kind: "fridge" | "school" | "you";
  tone?: string;
}
interface MapLine {
  kind: "walk" | "ride";
  points: [number, number][];
}
export interface MapView {
  pins: MapPin[];
  lines?: MapLine[];
  /** ids to frame; everything when left out */
  frame?: string[];
}
export interface PlacesMap {
  show(view: MapView): void;
  select(id: string | null): void;
  streets(): void;
  destroy(): void;
}

const ART: Record<MapPin["kind"], string> = {
  fridge:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="3" width="12" height="18" rx="2.5"/><path d="M6 10h12M9 6v1.5M9 13v3"/></svg>',
  school:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2.5 9.5 9.5-5 9.5 5-9.5 5-9.5-5Z"/><path d="M6.5 12v4.2c3 2.3 8 2.3 11 0V12"/></svg>',
  you: "",
};

export function mountPlacesMap(
  host: HTMLElement,
  { onSelect }: { onSelect?: (id: string) => void } = {},
): PlacesMap {
  const abort = new AbortController();
  let disposed = false,
    map: Leaflet.Map | null = null,
    L: typeof Leaflet | null = null,
    view: MapView | null = null,
    chosen: string | null = null,
    wantStreets = false,
    tiles: Leaflet.TileLayer | null = null,
    layer: Leaflet.LayerGroup | null = null;
  const markers = new Map<string, Leaflet.Marker>();

  function frame() {
    if (!L || !map || !view) return;
    const at = [
      ...view.pins
        .filter((p) => !view!.frame || view!.frame.includes(p.id))
        .map((p) => [p.lat, p.lon] as [number, number]),
      ...(view.lines || []).flatMap((l) => l.points),
    ];
    if (at.length)
      map.fitBounds(L.latLngBounds(at), { padding: [34, 34], maxZoom: 15, animate: false });
  }
  function draw() {
    if (!L || !map || !layer || !view) return;
    layer.clearLayers();
    markers.clear();
    (view.lines || []).forEach((l) =>
      L!
        .polyline(l.points, { className: "pm-line pm-line-" + l.kind, interactive: false })
        .addTo(layer!),
    );
    view.pins.forEach((p) => {
      const marker = L!.marker([p.lat, p.lon], {
        icon: L!.divIcon({
          className: "pm-pin pm-" + p.kind + (p.tone ? " is-" + p.tone : ""),
          html: ART[p.kind],
          iconSize: p.kind === "you" ? [20, 20] : [34, 34],
        }),
        title: p.label,
        alt: p.label,
        interactive: p.kind === "fridge" && !!onSelect,
        keyboard: p.kind === "fridge" && !!onSelect,
        zIndexOffset: p.kind === "you" ? 500 : 0,
      });
      marker.on("click", () => onSelect?.(p.id));
      marker.addTo(layer!);
      markers.set(p.id, marker);
    });
    frame();
    mark();
  }
  function mark() {
    markers.forEach((m, id) => {
      m.getElement()?.classList.toggle("is-on", id === chosen);
      m.setZIndexOffset(id === chosen ? 900 : 0);
    });
  }
  function streets() {
    wantStreets = true;
    if (!L || !map || tiles) return;
    tiles = L.tileLayer(TILES, { attribution: TILE_ATTR, maxZoom: 18 }).addTo(map);
    map.dragging.enable();
    map.touchZoom.enable();
    map.doubleClickZoom.enable();
    map.scrollWheelZoom.enable();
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
    }).setView([40.7, -73.94], 11);
    L.control.zoom({ position: "bottomright" }).addTo(map);
    map.createPane("land").style.zIndex = "150"; // under the street tiles
    layer = L.layerGroup().addTo(map);
    draw();
    if (wantStreets) streets();
    const resized = new ResizeObserver(() => {
      map?.invalidateSize({ animate: false });
      if (!tiles) frame();
    });
    resized.observe(host);
    abort.signal.addEventListener("abort", () => resized.disconnect());
    const r = await fetch(GEO_URL, { signal: abort.signal });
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
      view = next;
      draw();
    },
    select(id) {
      chosen = id;
      mark();
      const pin = id && view?.pins.find((p) => p.id === id);
      if (pin && map) map.setView([pin.lat, pin.lon], Math.max(map.getZoom(), 14));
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
