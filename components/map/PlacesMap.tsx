"use client";

import { mountPlacesMap, type MapView, type PlacesMap as Handle } from "@/lib/map/placesMap";
import { useEffect, useRef } from "react";

/** A map of places (lib/map/placesMap.ts). `streets` switches on the street
    background; until then a button over the map asks for it. */
export default function PlacesMap({
  label,
  view,
  selected = null,
  onSelect,
  streets,
  onStreets,
}: {
  label: string;
  view: MapView;
  selected?: string | null;
  onSelect?: (id: string) => void;
  streets: boolean;
  onStreets: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<Handle | null>(null);
  const pick = useRef(onSelect);
  useEffect(() => {
    pick.current = onSelect;
  }, [onSelect]);
  const canSelect = !!onSelect;

  useEffect(() => {
    const m = mountPlacesMap(
      host.current!,
      canSelect ? { onSelect: (id) => pick.current?.(id) } : {},
    );
    map.current = m;
    return () => {
      map.current = null;
      m.destroy();
    };
  }, [canSelect]);
  useEffect(() => map.current?.show(view), [view]);
  useEffect(() => map.current?.select(selected), [selected]);
  useEffect(() => {
    if (streets) map.current?.streets();
  }, [streets]);

  return (
    <div className="pm-shell">
      <div ref={host} className="pm-canvas" role="region" aria-label={label} />
      {!streets && (
        <button type="button" className="pm-gate" onClick={onStreets}>
          Show the streets
        </button>
      )}
    </div>
  );
}
