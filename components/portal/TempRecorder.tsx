"use client";

import TempChart from "@/components/site/TempChart";
import { errCode } from "@/lib/portal/deliveries";
import { describe, fmtClock, fmtF, SAFE_MAX_F, toF, type TempReading } from "@/lib/stb/tempchart";
import {
  collection,
  onSnapshot,
  query,
  where,
  type Firestore,
  type Timestamp,
} from "firebase/firestore";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";

const KEY = "stb-temp-session";
const MAX_READINGS = 500; // matches firestore.rules (temps.size() <= 500)
const STALE_MS = 5 * 60 * 1000; // no reading for 5 minutes: say so

interface Sensor {
  uid: string;
  name: string;
}
interface Session {
  boxId: string;
  sensor: Sensor;
  start: number;
  stop: number | null;
}

function load(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) as string);
    return s && s.boxId && s.sensor && s.sensor.uid && Number.isFinite(s.start) ? s : null;
  } catch {
    return null;
  }
}
function store(s: Session | null) {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {
    /* storage blocked: still works until the tab closes */
  }
}

/** The box ID of a recording left running, so the form can keep using it. */
export function savedBoxId(): string | null {
  const s = load();
  return s ? s.boxId : null;
}

const ago = (ms: number) => {
  const m = Math.floor((Date.now() - ms) / 60000);
  return m < 1
    ? "just now"
    : m === 1
      ? "1 minute ago"
      : m < 60
        ? m + " minutes ago"
        : Math.floor(m / 60) + " h " + (m % 60) + " min ago";
};

export interface RecorderHandle {
  readings(): TempReading[];
  finish(): void;
}

export default function TempRecorder({
  db,
  boxId,
  ref,
}: {
  db: Firestore;
  boxId: string;
  ref?: Ref<RecorderHandle>;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [sensors, setSensors] = useState<Sensor[] | null>(null);
  const [pick, setPick] = useState("");
  const [, setTick] = useState(0);
  const redraw = () => setTick((n) => n + 1);
  const [problem, setProblem] = useState("");
  const session = useRef<Session | null>(null);
  const all = useRef<TempReading[]>([]); // every reading since Start, { t, c }
  const stopReadings = useRef<(() => void) | null>(null);

  const kept = () => {
    const s = session.current;
    return s ? all.current.filter((r) => r.t >= s.start && (!s.stop || r.t <= s.stop)) : [];
  };

  function unlisten() {
    if (stopReadings.current) {
      stopReadings.current();
      stopReadings.current = null;
    }
  }
  /* Every reading since Start. It keeps listening after Stop too, so a
     reading the sensor took before Stop but sent late (it was off the
     hotspot) still makes it in, until the delivery is saved. */
  function listen() {
    unlisten();
    const s = session.current!;
    const q = query(
      collection(db, "sensors", s.sensor.uid, "readings"),
      where("at", ">=", new Date(s.start)),
    );
    stopReadings.current = onSnapshot(
      q,
      (snap) => {
        all.current = snap.docs
          .map((d) => {
            const v = d.data() as { at?: Timestamp; c?: number };
            return { t: v.at && v.at.toMillis ? v.at.toMillis() : NaN, c: v.c as number };
          })
          .filter((r) => Number.isFinite(r.t) && Number.isFinite(r.c))
          .sort((a, b) => a.t - b.t);
        setProblem("");
        redraw();
      },
      (err) => {
        console.error(err);
        setProblem("Couldn't load readings: " + errCode(err));
      },
    );
  }

  function finish() {
    unlisten();
    session.current = null;
    all.current = [];
    store(null);
    redraw();
  }
  function begin(sensor: Sensor | undefined) {
    if (!sensor) return;
    session.current = { boxId, sensor, start: Date.now(), stop: null };
    store(session.current);
    all.current = [];
    setProblem("");
    listen();
    redraw();
  }
  function end() {
    const s = session.current;
    if (s && !s.stop) {
      s.stop = Date.now();
      store(s);
      redraw();
    }
  }
  function resume() {
    const s = session.current;
    if (s) {
      s.stop = null;
      store(s);
      redraw();
    }
  }
  function discard() {
    if (
      !confirm(
        "Throw away this temperature log? The readings stay with the sensor, but this delivery won't have them.",
      )
    )
      return;
    finish();
  }

  // The list of box sensors, live.
  useEffect(
    () =>
      onSnapshot(
        collection(db, "sensors"),
        (snap) => {
          setSensors(
            snap.docs
              .map((d) => ({
                uid: d.id,
                name: String((d.data() as { name?: string }).name || "Sensor " + d.id.slice(0, 5)),
              }))
              .sort((a, b) => a.name.localeCompare(b.name)),
          );
        },
        (err) => {
          console.error(err);
          setSensors([]);
        },
      ),
    [db],
  );

  /* Show the recorder for this box. If a recording for this box was running
     when the page closed, it picks up again. */
  useEffect(() => {
    const s = load();
    session.current = s && s.boxId === boxId ? s : null;
    all.current = [];
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Restores a persisted recorder session for this box.
    setProblem("");
    if (session.current) listen();
    else unlisten();
    redraw();
    return unlisten;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, boxId]);

  // Keeps "3 minutes ago" true; skipped while a button in here has focus.
  useEffect(() => {
    const timer = setInterval(() => {
      if (session.current && !host.current?.contains(document.activeElement)) redraw();
    }, 20000);
    return () => clearInterval(timer);
  }, []);

  useImperativeHandle(ref, () => ({
    // The readings to save with the delivery: { t, c } with c to 0.01°C.
    readings() {
      if (!session.current) return [];
      if (!session.current.stop) end(); // saving ends the recording
      return kept()
        .slice(0, MAX_READINGS)
        .map((r) => ({ t: r.t, c: Math.round(r.c * 100) / 100 }));
    },
    finish,
  }));

  return (
    <div id="tempRecorder" className="tr" ref={host}>
      {renderBody()}
    </div>
  );

  function renderBody() {
    const s = session.current;
    if (!s) {
      if (!sensors) return <p className="p-muted">Looking for box sensors…</p>;
      if (!sensors.length)
        return (
          <p className="p-muted">
            No box sensors are set up yet. Ask an admin to add a box sensor.
          </p>
        );
      const chosen = sensors.some((x) => x.uid === pick) ? pick : sensors[0].uid;
      return (
        <div className="tr-idle">
          <ol className="tr-steps">
            <li>
              Turn on your phone&apos;s hotspot. On an iPhone, also turn on Maximize Compatibility.
            </li>
            <li>Switch on the sensor. Its light comes on once it&apos;s online.</li>
            <li>Press Start when you pick up the box, and Stop when you drop it off.</li>
          </ol>
          <div className="tr-row">
            <select
              className="tr-pick"
              aria-label="Which sensor is in this box"
              value={chosen}
              onChange={(e) => setPick(e.target.value)}
            >
              {sensors.map((x) => (
                <option key={x.uid} value={x.uid}>
                  {x.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn-sm solid"
              onClick={() => begin(sensors.find((x) => x.uid === chosen))}
            >
              Start recording
            </button>
          </div>
        </div>
      );
    }
    const rows = kept();
    const last = rows[rows.length - 1];
    const recording = !s.stop;
    const warm = !!last && toF(last.c) > SAFE_MAX_F;
    const quiet = Date.now() - (last ? last.t : s.start);
    return (
      <div className="tr-live">
        <div className="tr-head">
          <span className={"tr-state" + (recording ? " is-on" : "")}>
            {recording ? "Recording" : "Stopped"}
          </span>
          <span className="p-muted">
            {s.sensor.name +
              " · since " +
              fmtClock(s.start) +
              (s.stop ? " until " + fmtClock(s.stop) : "")}
          </span>
        </div>
        {last ? (
          <div className={"tr-now" + (warm ? " is-warm" : "")}>
            <span className="tr-temp">{fmtF(toF(last.c))}</span>
            <span className="p-muted">{Math.round(last.c * 10) / 10 + "°C · " + ago(last.t)}</span>
          </div>
        ) : (
          <p className="p-muted tr-wait">
            {recording
              ? "Waiting for the first reading (up to a minute). Is the hotspot on and the sensor's light lit?"
              : "No readings were recorded."}
          </p>
        )}
        {problem ? <p className="p-msg is-err">{problem}</p> : null}
        {warm ? (
          <p className="tr-warn">
            {"Warmer than " + SAFE_MAX_F + "°F. Add an ice pack and keep the box closed."}
          </p>
        ) : null}
        {recording && quiet > STALE_MS ? (
          <p className="p-muted">
            {"Nothing new for " +
              Math.floor(quiet / 60000) +
              " minutes. The sensor may be off the hotspot; it keeps measuring and catches up when it's back."}
          </p>
        ) : null}
        {rows.length > 1 ? (
          <div className="tr-chart">
            <TempChart readings={rows} />
            <p className="p-muted">{describe(rows)}</p>
          </div>
        ) : null}
        <div className="tr-row">
          {recording ? (
            <button type="button" className="btn-sm solid" onClick={end}>
              Stop recording
            </button>
          ) : (
            <button type="button" className="btn-sm " onClick={resume}>
              Keep recording
            </button>
          )}
          <button type="button" className="btn-sm quiet" onClick={discard}>
            Discard log
          </button>
        </div>
        <p className="p-muted tr-foot">
          {recording
            ? "You can close this page; recording carries on. The readings are saved with the delivery when you press Save delivery."
            : "These readings are saved with the delivery when you press Save delivery."}
        </p>
      </div>
    );
  }
}
