"use client";

import { wellFormed, type LogRow } from "@/components/log/logData";
import PlacesMap from "@/components/map/PlacesMap";
import Lines from "@/components/site/LineBadge";
import type { Dropoff } from "@/lib/data/dropoffs";
import {
  agoLabel,
  daysSince,
  freshness,
  mapsUrl,
  milesBetween,
  stockedFridges,
  type FridgeStatus,
} from "@/lib/fridges";
import { readPublicLog } from "@/lib/publicLog";
import { isReduced } from "@/lib/stb/motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/* The fridge finder: a list and a map of the fridges we've stocked. Dates
   come from the public delivery log. A visitor's location is used here, in
   the browser, to sort the list, and goes nowhere else. */

export type NearbyStations = Record<string, { name: string; routes: string[]; mins: number }[]>;
type Spot = { lat: number; lon: number };

const day = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
};
const street = (place: Dropoff) => place.address.split(",")[0];

function Card({
  f,
  stations,
  miles,
  failed,
  on,
  onShow,
}: {
  f: FridgeStatus;
  stations: NearbyStations[string];
  miles: number | null;
  failed: boolean;
  on: boolean;
  onShow: () => void;
}) {
  const { place } = f;
  const days = f.last ? daysSince(f.last) : null;
  // The nearest station, and the next one if it's a real alternative.
  const close = stations.filter((s, i) => !i || s.mins <= 10);
  return (
    <li id={place.slug} className={"fr-card" + (on ? " is-on" : "")}>
      <div className="fr-top">
        <h3>{place.title}</h3>
        {days !== null && (
          <span className={"fr-ago is-" + freshness(days)}>{"Stocked " + agoLabel(days)}</span>
        )}
      </div>
      <p className="fr-where">
        {street(place)}, {place.area}, {place.borough}
        {miles !== null && <b>{" · " + (miles < 0.1 ? "under 0.1" : miles.toFixed(1))} mi away</b>}
      </p>
      <dl className="fr-facts">
        <div>
          <dt>Last filled</dt>
          <dd>
            {f.last
              ? day(f.last) + ", " + Math.round(f.lastLbs) + " lbs"
              : failed
                ? "Couldn’t load the date"
                : "Checking…"}
          </dd>
        </div>
        <div>
          <dt>Hours</dt>
          <dd>{place.kind === "fridge" ? "Open 24/7" : "Check before you go"}</dd>
        </div>
        {close.length > 0 && (
          <div>
            <dt>Subway</dt>
            <dd>
              {close.map((s) => (
                <span key={s.name} className="fr-station">
                  {s.name} <Lines ids={s.routes} word="and" />{" "}
                  <span className="fr-walk">{s.mins} min walk</span>
                </span>
              ))}
            </dd>
          </div>
        )}
      </dl>
      <div className="fr-actions">
        <a className="fr-btn" href={mapsUrl(place.address)} target="_blank" rel="noopener">
          Directions<span className="vh"> to {place.title} in Google Maps (opens a new tab)</span>
        </a>
        <button type="button" className="fr-btn is-quiet" onClick={onShow}>
          Show on map<span className="vh">: {place.title}</span>
        </button>
      </div>
    </li>
  );
}

export default function FridgeFinder({ stations }: { stations: NearbyStations }) {
  const [rows, setRows] = useState<LogRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [me, setMe] = useState<Spot | null>(null);
  const [locating, setLocating] = useState(false);
  const [note, setNote] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [streets, setStreets] = useState(false);
  const mapBox = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ac = new AbortController();
    readPublicLog(ac.signal).then(
      (r) => {
        if (!ac.signal.aborted) setRows(wellFormed(r));
      },
      (err) => {
        if (ac.signal.aborted) return;
        console.warn("Fridge finder:", err?.message || err);
        setFailed(true);
      },
    );
    return () => ac.abort();
  }, []);

  const list = useMemo(() => {
    const all = stockedFridges(rows).map((f) => ({ f, miles: me && milesBetween(me, f.place) }));
    return me ? all.sort((a, b) => a.miles! - b.miles!) : all;
  }, [rows, me]);

  const view = useMemo(
    () => ({
      pins: [
        ...list.map(({ f }) => ({
          id: f.place.slug,
          lat: f.place.lat,
          lon: f.place.lon,
          label: f.place.title,
          kind: "fridge" as const,
          tone: f.last ? freshness(daysSince(f.last)) : "older",
        })),
        ...(me ? [{ id: "you", ...me, label: "You are here", kind: "you" as const }] : []),
      ],
      frame: me ? ["you", ...list.slice(0, 2).map(({ f }) => f.place.slug)] : undefined,
    }),
    [list, me],
  );

  const toCard = useCallback((slug: string) => {
    setSelected(slug);
    document
      .getElementById(slug)
      ?.scrollIntoView({ behavior: isReduced() ? "auto" : "smooth", block: "center" });
  }, []);
  // A link to one fridge (/fridges#flatbush) opens with it picked out.
  useEffect(() => {
    const sync = () => {
      const slug = decodeURIComponent(location.hash.slice(1));
      if (stockedFridges(null).some((f) => f.place.slug === slug)) setSelected(slug);
    };
    sync();
    addEventListener("hashchange", sync);
    return () => removeEventListener("hashchange", sync);
  }, []);

  function locate() {
    if (!("geolocation" in navigator)) {
      setNote("This browser can’t share a location. The list is sorted by date instead.");
      return;
    }
    setLocating(true);
    setNote("Finding where you are…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        setSelected(null);
        setMe({ lat: coords.latitude, lon: coords.longitude });
        setNote("Closest first. Your location stays on this device.");
      },
      (err) => {
        setLocating(false);
        setNote(
          err.code === err.PERMISSION_DENIED
            ? "Location is turned off for this site. You can still use the list and the map."
            : "Couldn’t find where you are. You can still use the list and the map.",
        );
      },
      { timeout: 12000, maximumAge: 300000 },
    );
  }

  return (
    <section className="wrap fr" id="fridges" aria-labelledby="frHd" data-no-anchor="">
      <header className="fr-head">
        <div>
          <h2 className="sec-title" id="frHd">
            {list.length} fridges we stock
          </h2>
          <p className="fr-sort" role="status">
            {note || "Most recently stocked first."}
          </p>
        </div>
        <button type="button" className="fr-btn" onClick={locate} disabled={locating}>
          {me ? "Update my location" : "Find the closest"}
        </button>
      </header>
      {failed && (
        <p className="fr-fail">
          The delivery log didn’t load, so we can’t show when each fridge was last stocked. The
          fridges and directions below still work. Reload the page to try again.
        </p>
      )}
      <div className="fr-grid">
        <ul className="fr-list">
          {list.map(({ f, miles }) => (
            <Card
              key={f.place.slug}
              f={f}
              stations={stations[f.place.slug] || []}
              miles={miles}
              failed={failed}
              on={selected === f.place.slug}
              onShow={() => {
                setSelected(f.place.slug);
                setStreets(true);
                mapBox.current?.scrollIntoView({
                  behavior: isReduced() ? "auto" : "smooth",
                  block: "nearest",
                });
              }}
            />
          ))}
        </ul>
        <div className="fr-map" ref={mapBox}>
          <PlacesMap
            label="Map of the fridges we stock. The same fridges are in the list."
            view={view}
            selected={selected}
            onSelect={toCard}
            streets={streets}
            onStreets={() => setStreets(true)}
          />
          <p className="fr-key">
            <span className="is-fresh">Stocked in the last 3 days</span>
            <span className="is-recent">Last 2 weeks</span>
            <span className="is-older">Longer ago</span>
          </p>
        </div>
      </div>
    </section>
  );
}
