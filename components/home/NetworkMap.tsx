"use client";

import { SITE_STATUS } from "@/lib/data/sites";
import { mountNetworkMap } from "@/lib/map/controller";
import { BREAKS, RAMP_OPACITY, SPEEDS, TL, type Controller, type GeoMeta } from "@/lib/map/model";
import { useMotion } from "@/lib/stb/useMotion";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

export default function NetworkMap({ summary }: { summary?: ReactNode }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<Controller | null>(null);
  const pendingEngage = useRef(false);
  const captionRef = useRef<HTMLParagraphElement>(null);
  const schoolsRef = useRef<HTMLElement>(null);
  const boroughsRef = useRef<HTMLElement>(null);
  const schoolsLblRef = useRef<HTMLSpanElement>(null);
  const boroughsLblRef = useRef<HTMLSpanElement>(null);
  const markRef = useRef<HTMLParagraphElement>(null);
  const scrubRef = useRef<HTMLInputElement>(null);
  const timeRef = useRef<HTMLSpanElement>(null);
  const hud = useMemo(
    () => ({
      caption: captionRef,
      schools: schoolsRef,
      boroughs: boroughsRef,
      schoolsLbl: schoolsLblRef,
      boroughsLbl: boroughsLblRef,
      mark: markRef,
      scrub: scrubRef,
      time: timeRef,
    }),
    [
      captionRef,
      schoolsRef,
      boroughsRef,
      schoolsLblRef,
      boroughsLblRef,
      markRef,
      scrubRef,
      timeRef,
    ],
  );

  const [gateHidden, setGateHidden] = useState(false);
  const [meta, setMeta] = useState<GeoMeta | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const { reduced: motionReduced } = useMotion();

  useEffect(() => {
    if (!hostRef.current) return;
    return mountNetworkMap({
      host: hostRef.current,
      hud,
      ctrlRef,
      pendingEngage,
      setMeta,
      setGateHidden,
      setPlaying,
    });
  }, [hud]);

  /* The HUD exists once the data has loaded: start the timeline. */
  useEffect(() => {
    if (meta) ctrlRef.current?.start();
  }, [meta]);
  useEffect(() => {
    ctrlRef.current?.setReduced(motionReduced);
  }, [motionReduced]);

  const legendItems: ReactNode[] = [];
  for (let i = 0; i <= BREAKS.length; i++) {
    const lo = i === 0 ? 0 : BREAKS[i - 1],
      hi = BREAKS[i];
    legendItems.push(
      <span className="lg-item" key={"r" + i}>
        <span
          className="lg-sw"
          style={{ background: "var(--brand)", opacity: RAMP_OPACITY[i] }}
        ></span>
        {hi === undefined ? lo + "% and over" : lo + "–" + hi + "%"}
      </span>,
    );
  }
  /* The legend belongs over the data it explains: once the data is in, it
     moves onto the map as a floating card. */
  const legend = meta ? (
    <div
      id="networkMapLegend"
      className="map-legend map-legend-card"
      aria-label={"Legend: " + meta.indicator}
    >
      <span className="lg-title">% on SNAP</span>
      {legendItems}
      <span className="lg-item">
        <span className="lg-sw lg-nodata"></span>no data
      </span>
      <span className="lg-sep" aria-hidden="true"></span>
      <span className="lg-title">Sites</span>
      {/* Status key: the same pin marks the map draws, from SITE_STATUS. */}
      {SITE_STATUS.map((st) => (
        <span className="lg-item" key={st.key}>
          <span className="lg-pin">
            <span className={"pin-dot pin-" + st.key}></span>
          </span>
          {st.label}
        </span>
      ))}
      <span className="lg-item">
        <span className="lg-pin">
          <span className="pin-dot pin-fridge"></span>
        </span>
        Community fridge
      </span>
    </div>
  ) : null;

  return (
    <>
      <div className="map-shell">
        <div
          id="networkMap"
          ref={hostRef}
          className="map-canvas"
          role="region"
          aria-label="Interactive map of New York City community districts, Stock The Block schools in NYC and Nassau County, and the community fridges they deliver to"
          tabIndex={0}
        ></div>
        <button
          type="button"
          className="map-gate"
          aria-label="Enable map panning and zooming"
          hidden={gateHidden}
          onClick={() => {
            if (ctrlRef.current) ctrlRef.current.engage();
            else pendingEngage.current = true;
          }}
        >
          <span>Tap to explore the map and show streets</span>
        </button>
        {legend}
        {meta && (
          <>
            <div className="map-hud">
              <div className="hud-counts" aria-hidden="true">
                <span className="hud-stat">
                  <b id="hudSchools" ref={schoolsRef}>
                    0
                  </b>
                  <span id="hudSchoolsLbl" ref={schoolsLblRef}>
                    partner schools
                  </span>
                </span>
                <span className="hud-stat">
                  <b id="hudBoroughs" ref={boroughsRef}>
                    0
                  </b>
                  <span id="hudBoroughsLbl" ref={boroughsLblRef}>
                    fridges
                  </span>
                </span>
              </div>
              <p className="hud-caption" id="hudCaption" role="status" ref={captionRef}></p>
            </div>
            {/* The disambiguation watermark lives inside the map frame, so it
                cannot be scrolled away from the thing it qualifies. */}
            <p className="map-watermark" id="projWatermark" hidden ref={markRef}>
              <strong>PROJECTION</strong> illustrative scenario — not a forecast, and no dot is a
              real school
            </p>
            <div className="map-playbar">
              <button
                type="button"
                className={"pb-btn pb-play" + (playing ? " is-playing" : "")}
                id="pbPlay"
                aria-label={playing ? "Pause the projection" : "Play the projection"}
                onClick={() => ctrlRef.current?.togglePlay()}
              >
                <span className="pb-icon" aria-hidden="true"></span>
              </button>
              <input
                type="range"
                className="pb-scrub"
                id="pbScrub"
                min="0"
                max={TL.END}
                step="100"
                defaultValue="0"
                aria-label="Projection timeline"
                aria-valuetext="Start"
                ref={scrubRef}
                onInput={(e) => ctrlRef.current?.scrub(+e.currentTarget.value)}
              />
              <span className="pb-time" id="pbTime" ref={timeRef}>
                0:00
              </span>
              <span className="pb-speeds" role="group" aria-label="Playback speed">
                {SPEEDS.map((x) => (
                  <button
                    type="button"
                    className="pb-rate"
                    data-speed={x}
                    key={x}
                    aria-pressed={x === speed}
                    onClick={() => {
                      setSpeed(x);
                      ctrlRef.current?.setSpeed(x);
                    }}
                  >
                    {x}×
                  </button>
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
        <p>
          The shading and the school pins are real. The spread you see when you press play is a
          “what if”: it shows what a student-run network could look like across the city, not
          anything that has happened. None of the pale dots is a real school.
        </p>
        <p>
          Shading shows the percent of residents getting SNAP in each community district, from NYC
          Council Data Team analysis of NYC Human Resources Administration and NYC Department of
          City Planning data, September 2025. It is not a map of where we operate.
        </p>
        <p className="cite" id="networkMapCite">
          {meta
            ? meta.indicator +
              " (" +
              meta.geography_level +
              "). Source: " +
              meta.indicator_source +
              ". Vintage: " +
              meta.indicator_vintage +
              ". Boundaries: NYC Department of City Planning via NYC Open Data."
            : ""}
        </p>
        <p className="cite">
          School pins are placed from public campus addresses and have not been checked against a
          geocoder; run <code>tools/geocode.mjs</code> to regenerate them from a live service. The
          Brooklyn community fridge’s exact location is not published yet, so its pin is
          borough-level. New Hyde Park Memorial High School is in Nassau County, outside the city,
          so its pin sits east of the shaded districts. Street map © OpenStreetMap contributors.
        </p>
      </details>
    </>
  );
}
