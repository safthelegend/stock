"use client";

import PlacesMap from "@/components/map/PlacesMap";
import Lines from "@/components/site/LineBadge";
import { findDropoff, type Dropoff } from "@/lib/data/dropoffs";
import { SITES } from "@/lib/data/sites";
import { mapsUrl } from "@/lib/fridges";
import type { MapView } from "@/lib/map/placesMap";
import { isReduced } from "@/lib/stb/motion";
import { routeColor } from "@/lib/transit/lines";
import { dropoffs, schools } from "@/lib/portal/deliveries";
import {
  decodeLine,
  schoolSlug,
  type Plan,
  type PlanLeg,
  type RideLeg,
  type SchoolPlans,
} from "@/lib/transit/plans";
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Combo from "./Combo";
import { PortalIcon, type PortalIconName } from "./ui";

/* How to get a box from a school to a drop-off: ready-made steps
   (lib/data/transit, built by tools/transit.ts from the MTA's timetables)
   beside a map. The site never asks an MTA server for anything, which its
   data terms don't allow; live times are one tap away in Google Maps. */

export interface Trip {
  from: string;
  to: string;
}

const and = (list: string[], word = "or") =>
  list.length < 2
    ? list.join("")
    : list.slice(0, -1).join(", ") + " " + word + " " + list[list.length - 1];
const feet = (miles: number) =>
  miles < 0.1
    ? Math.max(50, Math.round((miles * 5280) / 50) * 50) + " ft"
    : miles.toFixed(1) + " mi";
const lineNames = (l: RideLeg) => l.lines.map((x) => x.id);

/** The lines a way uses, in order: what tells two ways apart. */
function PlanName({ plan }: { plan: Plan }) {
  const rides = plan.legs.filter((l): l is RideLeg => l.kind === "ride");
  if (!rides.length) return <>Walk</>;
  return rides.map((l, i) => (
    <Fragment key={i}>
      {i > 0 && (
        <span className="dx-then">
          <span aria-hidden="true">›</span>
          <span className="vh">, then </span>
        </span>
      )}
      <Lines ids={lineNames(l)} />
    </Fragment>
  ));
}

/** The map's view of a way: each leg along its real streets or tracks in its
    line's colour, and the stops where you get on, change and get off. */
function planMap(plan: Plan, school: string, place: Dropoff): Pick<MapView, "lines" | "pins"> {
  const legs = plan.legs.filter((l) => l.kind !== "change");
  const stops: MapView["pins"] = [];
  const stop = (name: string, [lat, lon]: [number, number], color: string, ids: string[]) => {
    // Getting off one line and onto another at the same place is one stop.
    const last = stops[stops.length - 1];
    if (last && last.label === name) {
      last.tag = ids;
      return;
    }
    stops.push({ id: "stop" + stops.length, kind: "stop", lat, lon, label: name, color, tag: ids });
  };
  const lines = legs.map((l) => {
    const points = decodeLine(l.line);
    if (l.kind === "walk") return { kind: l.kind, points };
    const color = routeColor(l.lines[0].id),
      calls = decodeLine(l.calls);
    stop(l.from, calls[0], color, lineNames(l));
    stop(l.to, calls[calls.length - 1], color, []);
    return { kind: l.kind, points, color, calls };
  });
  const [lat, lon] = lines[0].points[0];
  return {
    lines,
    pins: [
      {
        id: "end",
        kind: "fridge",
        lat: place.lat,
        lon: place.lon,
        label: place.title,
        tone: "fresh",
        tag: [],
      },
      ...stops,
      { id: "school", kind: "school", lat, lon, label: school, tag: [] },
    ],
  };
}

/** A step's heading, which shows that step on the map. */
function See({ on, onSee, children }: { on: boolean; onSee?: () => void; children: ReactNode }) {
  if (!onSee) return <h3>{children}</h3>;
  return (
    <h3>
      <button type="button" className="dx-see" aria-pressed={on} onClick={onSee}>
        {children}
      </button>
    </h3>
  );
}

function Leg({
  leg,
  next,
  place,
  on,
  onSee,
}: {
  leg: PlanLeg;
  next?: PlanLeg;
  place: Dropoff;
  on: boolean;
  onSee?: () => void;
}) {
  const icon: PortalIconName =
    leg.kind === "walk" ? "walk" : leg.kind === "change" ? "swap" : leg.mode;
  return (
    <li className={"dx-leg is-" + leg.kind + (on ? " is-seen" : "")}>
      <PortalIcon name={icon} cls="dx-ico" />
      <div className="dx-body">
        {leg.kind === "walk" ? (
          <>
            <See on={on} onSee={onSee}>
              {"Walk to " + (leg.to || place.title)}
            </See>
            <p className="dx-meta">{leg.mins + " min, " + feet(leg.miles)}</p>
            {leg.steps.length > 0 && (
              <ol className="dx-turns">
                {leg.steps.map((s, i) => (
                  <li key={i}>
                    <span>{s.do}</span> <span className="dx-far">{feet(s.miles)}</span>
                  </li>
                ))}
              </ol>
            )}
          </>
        ) : leg.kind === "change" ? (
          <>
            <h3>
              {next?.kind === "ride" ? (
                <>
                  Change to the <Lines ids={lineNames(next)} /> at {leg.at}
                </>
              ) : (
                "Change at " + leg.at
              )}
            </h3>
            <p className="dx-meta">{"About " + leg.mins + " min, without leaving the station"}</p>
          </>
        ) : (
          <>
            <See on={on} onSee={onSee}>
              Take the <Lines ids={lineNames(leg)} /> {leg.mode === "bus" ? "bus" : "train"} to{" "}
              {leg.to}
            </See>
            <p className="dx-meta">
              {leg.mins + " min. One comes about every " + leg.every + " min."}
            </p>
            {leg.sign && (
              <p>
                At {leg.from}, follow the signs for <b>{leg.sign}</b>.
              </p>
            )}
            <ul className="dx-lines">
              {leg.lines.map((l) => (
                <li key={l.id}>
                  <Lines ids={[l.id]} />
                  <span>
                    {"toward " + and(l.toward) + ", "}
                    {l.stops + (l.stops === 1 ? " stop" : " stops")}
                  </span>
                </li>
              ))}
            </ul>
            <p>
              Get off at <b>{leg.to}</b>.
              {leg.before ? " The stop before it is " + leg.before + "." : ""}
            </p>
          </>
        )}
      </div>
    </li>
  );
}

function Plans({
  plans,
  place,
  school,
  timetable,
  onLog,
}: {
  plans: Plan[];
  place: Dropoff;
  school: string;
  timetable: string;
  onLog: () => void;
}) {
  const [way, setWay] = useState(0);
  /* The leg being looked at on the map; null shows the whole trip. Legs that
     are a change of trains have nothing to draw, so lines skip them. */
  const [seen, setSeen] = useState<number | null>(null);
  const mapBox = useRef<HTMLDivElement>(null);
  const plan = plans[way] || plans[0];
  const drawn = useMemo(() => planMap(plan, school, place), [plan, school, place]);
  const view = useMemo<MapView>(
    () => ({
      ...drawn,
      focus:
        seen === null ? null : plan.legs.slice(0, seen).filter((l) => l.kind !== "change").length,
    }),
    [drawn, plan, seen],
  );
  const see = (i: number) => {
    setSeen(i === seen ? null : i);
    mapBox.current?.scrollIntoView({
      behavior: isReduced() ? "auto" : "smooth",
      block: "nearest",
    });
  };
  const borough = SITES.find((s) => s.name === school)?.borough || "New York";
  const when = new Date(timetable + "T12:00:00").toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    <>
      {plans.length > 1 && (
        <div className="dx-ways" role="group" aria-label="Ways to get there">
          {plans.map((p, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={p === plan}
              onClick={() => {
                setWay(i);
                setSeen(null);
              }}
            >
              <b>
                <PlanName plan={p} />
              </b>
              <span>{p.mins + " min, " + p.walkMins + " on foot"}</span>
            </button>
          ))}
        </div>
      )}
      <div className="dx-grid">
        <div className="p-card dx-card">
          <p className="dx-total">
            <b>{"About " + plan.mins + " min"}</b> door to door, with a typical wait. Pick a step to
            see it on the map.
          </p>
          <ol className="dx-legs">
            {plan.legs.map((l, i) => (
              <Leg
                key={way + "-" + i}
                leg={l}
                next={plan.legs[i + 1]}
                place={place}
                on={seen === i}
                onSee={l.kind === "change" ? undefined : () => see(i)}
              />
            ))}
            <li className="dx-leg is-end">
              <PortalIcon name="check" cls="dx-ico" />
              <div className="dx-body">
                <h3>{"You’re at " + place.title}</h3>
                <p className="dx-meta">
                  {place.address + (place.host ? ", at " + place.host : "")}
                </p>
              </div>
            </li>
          </ol>
          <div className="dx-actions">
            <a
              className="btn-sm solid"
              href={mapsUrl(place.address, school + ", " + borough + ", NY")}
              target="_blank"
              rel="noopener"
            >
              Live times in Google Maps
            </a>
            <button type="button" className="btn-sm" onClick={onLog}>
              Log this delivery
            </button>
          </div>
          <p className="dx-fine">
            {"Made from the MTA’s timetable for a weekday afternoon (" + when + "). "}
            Trains and buses change, so check the live times before you leave. Walking directions ©
            OpenStreetMap contributors.
          </p>
        </div>
        <div className="dx-map" ref={mapBox}>
          <PlacesMap
            label={
              "Map of the way from " +
              school +
              " to " +
              place.title +
              ". The steps are in the list."
            }
            view={view}
            streets
            action={seen === null ? undefined : { label: "Whole trip", run: () => setSeen(null) }}
          />
        </div>
      </div>
    </>
  );
}

export default function DirectionsTab({
  hidden,
  verified,
  trip,
  onTrip,
  onLog,
}: {
  hidden: boolean;
  verified: boolean;
  trip: Trip;
  onTrip: (trip: Trip) => void;
  onLog: () => void;
}) {
  const lists = useMemo(() => ({ from: schools(), to: dropoffs() }), []);
  /* One school's directions at a time, loaded when it's first picked.
     "none" is a school with no fridge settled yet. */
  const [loaded, setLoaded] = useState<{
    school: string;
    plans: SchoolPlans | "none" | "failed";
  } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const settled = SITES.some((s) => s.name === trip.from && s.dropoffs?.length);
  const wanted = verified && !hidden && trip.from ? trip.from : "";

  useEffect(() => {
    if (!wanted) return;
    let on = true;
    const done = (plans: SchoolPlans | "none" | "failed") => {
      if (on) setLoaded({ school: wanted, plans });
    };
    if (!settled) void Promise.resolve("none" as const).then(done);
    else
      import(`@/lib/data/transit/${schoolSlug(wanted)}.json`).then(
        (m) => done(m.default as SchoolPlans),
        (err) => {
          console.error(err);
          done("failed");
        },
      );
    return () => {
      on = false;
    };
  }, [wanted, settled, attempt]);

  const place = findDropoff(trip.to);
  const now = loaded && loaded.school === trip.from ? loaded.plans : null;
  const plans = now && typeof now === "object" && place ? now.to[place.slug] : undefined;

  return (
    <section
      id="tab-directions"
      role="tabpanel"
      aria-labelledby="t-directions"
      hidden={hidden}
      className="dx"
    >
      {!verified ? (
        <div className="p-card">
          <p className="p-muted">
            Directions open up once an admin verifies your account. Until then, ask your school’s
            rep how to get to the fridge.
          </p>
        </div>
      ) : (
        <>
          <div className="p-card dx-pick">
            <div className="route">
              <div className="p-field">
                <label htmlFor="dxFrom">From</label>
                <Combo
                  id="dxFrom"
                  options={lists.from}
                  value={trip.from}
                  onPick={(from) => onTrip({ ...trip, from })}
                  placeholder="Pick your school"
                  empty="No partner school matches."
                  detailIcon="school"
                />
              </div>
              <div className="p-field">
                <label htmlFor="dxTo">To</label>
                <Combo
                  id="dxTo"
                  options={lists.to}
                  value={trip.to}
                  onPick={(to) => onTrip({ ...trip, to })}
                  placeholder="Pick a fridge"
                  empty="No drop-off matches."
                />
              </div>
            </div>
          </div>
          <div aria-live="polite">
            {!trip.from || !place ? (
              <p className="dx-note">Pick a school and a fridge to see how to get there.</p>
            ) : now === "none" ? (
              <p className="dx-note">
                {trip.from + " doesn’t have a fridge settled yet, so there are no steps here. "}
                <a href={mapsUrl(place.address, trip.from + ", NY")} target="_blank" rel="noopener">
                  Look up the trip in Google Maps
                </a>
              </p>
            ) : now === "failed" ? (
              <p className="dx-note">
                The directions didn’t load.{" "}
                <button type="button" className="p-link" onClick={() => setAttempt((n) => n + 1)}>
                  Try again
                </button>
              </p>
            ) : !plans ? (
              <p className="dx-note">Getting the directions…</p>
            ) : null}
          </div>
          {plans && place && (
            <Plans
              key={trip.from + ">" + trip.to}
              plans={plans}
              place={place}
              school={trip.from}
              timetable={(now as SchoolPlans).timetable}
              onLog={onLog}
            />
          )}
        </>
      )}
    </section>
  );
}
