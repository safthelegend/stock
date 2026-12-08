"use client";

import { useHydrated } from "@/lib/hooks/useHydrated";
import { unitMode } from "@/lib/stb/effects";
import { isReduced } from "@/lib/stb/motion";
import { useEffect, useRef, useState } from "react";

/* The stat band in #network: 880,000 / 4% / partner schools, the count-up
   when it scrolls into view, and the 4% what-if slider (mainpage.js
   "counters" + "4% what-if slider"). */

/* NYC Comptroller, FY25: 67 buildings donated, out of the 1,675 buildings
   that serve school food. 67 of 1,675 is the 4%; the report also cites
   1,319 buildings, but 67 of 1,319 would be 5%, so 1,675 is the base here. */
const BUILDINGS = 1675,
  DONATING = 67;
const LBS_PER_BUILDING = 2156; /* ≈978 kg/school/yr, 2025 share-table study */
const LBS_PER_MEAL = 1.2; /* Feeding America */

const fmtN = (n: number) => n.toLocaleString("en-US");
function big(n: number): string {
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, "") + " million";
  if (n >= 1e4) return fmtN(Math.round(n / 1000) * 1000);
  return fmtN(Math.round(n / 100) * 100);
}

export default function NetworkStatBand() {
  const bandRef = useRef<HTMLDivElement>(null);
  const [meals, setMeals] = useState(880000);
  const [countPct, setCountPct] = useState(4);
  const mounted = useHydrated();
  const [touched, setTouched] = useState(false);
  const [p, setP] = useState(4);
  const [metric, setMetric] = useState(false);

  /* Counters: the two sourced NYC figures count up the first time the band
     is in view (top above 90% of the viewport). */
  useEffect(() => {
    const band = bandRef.current;
    if (!band) return;
    const rafs = new Set<number>();
    function count(target: number, onTick: (v: number) => void) {
      if (isReduced()) {
        onTick(target);
        return;
      }
      const t0 = performance.now(),
        dur = 1200;
      const tick = (now: number) => {
        const q = Math.min((now - t0) / dur, 1);
        onTick(Math.round(target * (1 - Math.pow(1 - q, 3))));
        if (q < 1) {
          const id = requestAnimationFrame((n) => {
            rafs.delete(id);
            tick(n);
          });
          rafs.add(id);
        }
      };
      tick(t0);
    }
    const io = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        io.disconnect();
        count(880000, setMeals);
        count(4, setCountPct);
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(band);
    return () => {
      io.disconnect();
      rafs.forEach(cancelAnimationFrame);
    };
  }, []);

  const n = Math.round((BUILDINGS * p) / 100);
  const extraLbs = Math.max(0, n - DONATING) * LBS_PER_BUILDING;
  const amount = metric ? big(extraLbs * 0.45359237) + " kg" : big(extraLbs) + " lbs";
  const mealsSaved = big(extraLbs / LBS_PER_MEAL);
  const today = p <= 4;

  return (
    /* The numbers behind the why: the 4% what-if slider and friends. */
    <div className="statband" id="statband" ref={bandRef}>
      <div className="grid">
        <div className="cell fade-in-up" data-stat="">
          <p className="figure fig" id="statMeals">
            {fmtN(meals)}
          </p>
          <p className="cap">school meals served every day in NYC</p>
        </div>
        <div className="cell fade-in-up" data-stat="" style={{ transitionDelay: "90ms" }}>
          <p className="figure fig" id="statPct">
            {(touched ? p : countPct) + "%"}
          </p>
          <p className="cap" id="pctCap">
            {today
              ? "of NYC school buildings donate their leftover food"
              : "If this many NYC school buildings donated (" +
                fmtN(n) +
                " of " +
                fmtN(BUILDINGS) +
                ")"}
          </p>
          {/* What-if slider. Drag the share of buildings that donate and see the
              food it would save. Every input is sourced in the cite line below. */}
          <div className="pct-whatif" id="pctWhatIf" hidden={!mounted}>
            <input
              type="range"
              className="pct-range"
              id="pctRange"
              min="4"
              max="100"
              step="1"
              value={p}
              aria-label="Share of NYC school buildings that donate leftover food"
              aria-valuetext={
                today
                  ? "4 percent, today: " + DONATING + " buildings donate."
                  : p +
                    " percent, " +
                    fmtN(n) +
                    " buildings: about " +
                    amount +
                    " more food saved each school year, about " +
                    mealsSaved +
                    " meals. Estimate."
              }
              style={{ "--fill": (((p - 4) / 96) * 100).toFixed(2) + "%" } as React.CSSProperties}
              onChange={(e) => {
                setTouched(true);
                setMetric(unitMode() === "metric");
                setP(+e.target.value);
              }}
            />
            <div className="pct-scale" aria-hidden="true">
              <span>4% today</span>
              <span>50%</span>
              <span>100%</span>
            </div>
            <p className="pct-result" id="pctResult">
              {today ? (
                <>
                  That’s {DONATING} of {fmtN(BUILDINGS)} buildings. Drag to see what more schools
                  could save.
                </>
              ) : (
                <>
                  <b>about {amount}</b>more food saved each school year, about {mealsSaved} meals.
                  <span className="est">estimate</span>
                </>
              )}
            </p>
          </div>
        </div>
        <div className="cell fade-in-up" data-stat="" style={{ transitionDelay: "180ms" }}>
          <p className="figure fig" id="statSchools">
            10
          </p>
          <p className="cap">Partner Schools</p>
        </div>
      </div>
    </div>
  );
}
