"use client";

import SiteLink from "@/components/site/SiteLink";
import TempChart from "@/components/site/TempChart";
import { findDropoff, siteLabel } from "@/lib/data/dropoffs";
import { SAFE_MAX_F, describe, summary } from "@/lib/stb/tempchart";
import { useEffect, useRef, useState } from "react";
import { STATUS, lbs, shortDay, type LogRow } from "./logData";

/* One delivery in a day's list: the school, its status and weight, and
   "See details", which opens the fridge it went to, the foods, its photos
   (fetched only then) and the box's temperature log once that's public. */

export function Chev() {
  return (
    <svg
      className="chev"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export interface PhotoSource {
  /** the photo's data URL, null if it's gone; rejects if it didn't load */
  get(key: string): Promise<string | null>;
  /** forget a failed load, so the next try asks again */
  forget(key: string): void;
}
export type ViewPhoto = (src: string, alt: string) => void;

/* A delivery's photos are publicPhotos/<id>, then <id>_2, <id>_3... r.photos
   says how many, when it's more than one. Only a photo that's gone (the
   database says there's no such photo) takes its spot away with it. One that
   fails to load keeps its spot and tries again: twice on its own (in the
   PhotoSource), then whenever it's tapped. */
function photoId(r: LogRow, i: number) {
  return i === 0 ? r.id : r.id + "_" + (i + 1);
}

function DvPhoto({
  r,
  i,
  n,
  started,
  source,
  onGone,
  onView,
}: {
  r: LogRow;
  i: number;
  n: number;
  started: boolean;
  source: PhotoSource;
  onGone: () => void;
  onView: ViewPhoto;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [gone, setGone] = useState(false);
  const [shown, setShown] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const gone0 = useRef(onGone);
  useEffect(() => {
    gone0.current = onGone;
  });
  const label = n === 1 ? "See the photo larger" : "See photo " + (i + 1) + " of " + n + " larger";
  const alt =
    n === 1
      ? "The food from this delivery"
      : "The food from this delivery, photo " + (i + 1) + " of " + n;

  useEffect(() => {
    if (!started) return;
    let on = true;
    const key = photoId(r, i);
    source.get(key).then(
      (u) => {
        if (!on) return;
        if (!u) {
          setGone(true);
          if (i === 0) gone0.current();
          return;
        }
        setFailed(false);
        setUrl(u);
      },
      () => {
        source.forget(key);
        if (on) setFailed(true);
      },
    );
    return () => {
      on = false;
    };
  }, [started, attempt, r, i, source]);

  if (gone) return null;
  return (
    <button
      type="button"
      className={"dv-photo" + (failed ? " is-failed" : "")}
      aria-label={failed ? "This photo didn’t load. Try again" : label}
      onClick={() => {
        if (failed) {
          setFailed(false);
          setAttempt((a) => a + 1);
          return;
        }
        if (!url) return;
        onView(url, alt);
      }}
    >
      <img
        alt={alt}
        src={url || undefined}
        className={shown ? "is-in" : undefined}
        onLoad={() => setShown(true)}
      />
    </button>
  );
}

function TempLog({ temps }: { temps: unknown }) {
  const s = summary(temps);
  if (!s) return null;
  return (
    <div className="dv-temps">
      <p className="dv-temps-head">
        <b>Box temperature</b>
        {s.over ? (
          <span className="warm">
            {s.over + " of " + s.count + " readings above " + SAFE_MAX_F + "°F"}
          </span>
        ) : (
          <span className="ok">{"Stayed at or below " + SAFE_MAX_F + "°F"}</span>
        )}
      </p>
      <TempChart readings={temps} />
      <p>
        {describe(temps) +
          ". The dashed line is " +
          SAFE_MAX_F +
          "°F, the food-safety limit for cold food."}
      </p>
    </div>
  );
}

export default function DeliveryItem({
  r,
  open,
  onToggle,
  source,
  onView,
}: {
  r: LogRow;
  open: boolean;
  onToggle: (id: string) => void;
  source: PhotoSource;
  onView: ViewPhoto;
}) {
  // Photos load the first time the details open, and stay loaded.
  const [started, setStarted] = useState(open);
  if (open && !started) setStarted(true);
  const [noPhoto, setNoPhoto] = useState(false);
  const hasPhoto = !!r.photo && !noPhoto;
  const n = Math.min(r.photos || 1, 4);

  // A verified delivery puts its fridge on the finder, so it can link there.
  const fridge = r.status === "accepted" ? findDropoff(r.site) : null;
  const facts: [string, string | undefined][] = [
    ["From", r.school],
    ["Delivered to", r.site && siteLabel(r.site)],
    ["Weight", lbs(r.weightLbs)],
    ["Foods", r.foods + (r.foods === 1 ? " kind" : " kinds")],
  ];
  const photo = (i: number) => (
    <DvPhoto
      key={i}
      r={r}
      i={i}
      n={n}
      started={started}
      source={source}
      onGone={() => setNoPhoto(true)}
      onView={onView}
    />
  );

  return (
    <li className={"dv" + (open ? " is-open" : "")}>
      <div className="dv-row">
        {/* Entries from before schools were recorded say so plainly. */}
        <h3 className="dv-title">{(r.school || "Partner School") + " Delivery"}</h3>
        <div className="dv-meta">
          <span className={"st s-" + r.status}>{STATUS[r.status]}</span>
          <span>{lbs(r.weightLbs)}</span>
          <button
            className="dv-more"
            type="button"
            aria-expanded={open}
            aria-controls={"dv-" + r.id}
            onClick={() => onToggle(r.id)}
          >
            <span>{open ? "Hide details" : "See details"}</span>
            <Chev />
          </button>
        </div>
      </div>
      <div className="fold">
        <div className="fold-in" id={"dv-" + r.id}>
          <div className={"dv-detail" + (hasPhoto ? "" : " no-photo")}>
            {hasPhoto && (
              <div className="dv-photos">
                {photo(0)}
                {n > 1 && (
                  <div className="dv-thumbs">
                    {Array.from({ length: n - 1 }, (_, k) => photo(k + 1))}
                  </div>
                )}
                <p className="dv-cap">{shortDay(r.date) + " · " + lbs(r.weightLbs)}</p>
              </div>
            )}
            <dl className="dv-facts">
              {facts.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd className={v ? undefined : "is-none"}>
                    {k === "Delivered to" && fridge ? (
                      <SiteLink href={"/fridges#" + fridge.slug}>{v}</SiteLink>
                    ) : (
                      v || "Not recorded yet"
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            <TempLog temps={r.temps} />
          </div>
        </div>
      </div>
    </li>
  );
}
