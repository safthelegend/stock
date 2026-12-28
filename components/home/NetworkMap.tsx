"use client";

import { SITES, SITE_STATUS } from "@/lib/data/sites";
import { mountNetworkMap } from "@/lib/map/controller";
import { BREAKS, RAMP_N, TL, type Controller, type GeoMeta } from "@/lib/map/model";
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

  const legend = meta ? (
    <div id="networkMapLegend" className="map-key" aria-label={"Legend: " + meta.indicator}>
      {/* Only the kinds of school that are on the map, from SITE_STATUS. */}
      {SITE_STATUS.filter((st) => SITES.some((s) => s.status === st.key)).map((st) => (
        <span className="mk-item" key={st.key}>
          <span className={"pin-dot pin-" + st.key} />
          {st.key === "active" ? "Partner school" : st.label + " school"}
        </span>
      ))}
      <span className="mk-item">
        <span className="pin-dot pin-fridge" />
        Fridge or food bank
      </span>
      <span className="mk-ramp">
        Residents on SNAP: under {BREAKS[0]}%
        <span aria-hidden="true">
          {Array.from({ length: RAMP_N }, (_, i) => (
            <i key={i} style={{ background: `var(--ramp-${i})` }} />
          ))}
        </span>
        {BREAKS[BREAKS.length - 1]}% and over
      </span>
    </div>
  ) : null;

  return (
    <>
      <div className="map-shell">
        <div className="map-view">
          <div
            id="networkMap"
            ref={hostRef}
            className="map-canvas"
            role="region"
            aria-label="Interactive map of New York City community districts, Stock The Block schools in NYC and Nassau County, and the community fridges and food banks they deliver to"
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
            <span>Tap to explore and show streets</span>
          </button>
          {meta && (
            /* Kept on the map itself, so it can't be scrolled away from the
             thing it qualifies. */
            <p className="map-watermark" id="projWatermark" hidden ref={markRef}>
              <strong>What if:</strong> an illustration, not a forecast. No pale dot is a real
              school.
            </p>
          )}
        </div>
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
                    drop-offs
                  </span>
                </span>
              </div>
              <p className="hud-caption" id="hudCaption" role="status" ref={captionRef}></p>
            </div>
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
            </div>
            {legend}
          </>
        )}
      </div>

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
          School and drop-off pins are placed from public street addresses. New Hyde Park Memorial
          High School is in Nassau County, outside the city, so its pin sits east of the shaded
          districts. Street map © OpenStreetMap contributors.
        </p>
      </details>
    </>
  );
}
