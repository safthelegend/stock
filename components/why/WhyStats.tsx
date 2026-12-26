"use client";

import { DELIVERING_COUNT } from "@/lib/data/sites";
import { useHydrated } from "@/lib/hooks/useHydrated";
import { unitMode } from "@/lib/stb/effects";
import { useState } from "react";

/* The numbers behind Our Why: 880,000 / 4% / partner schools, the 4%
   what-if slider, and where the figures come from. */

/* NYC Comptroller, FY25: 67 buildings donated, out of the 1,675 buildings
   that serve school food. 67 of 1,675 is the 4%; the report also cites
   1,319 buildings, but 67 of 1,319 would be 5%, so 1,675 is the base here. */
const MEALS_A_DAY = 880000,
  BUILDINGS = 1675,
  DONATING = 67;
const LBS_PER_BUILDING = 2156; /* ≈978 kg/school/yr, 2025 share-table study */
const LBS_PER_MEAL = 1.2; /* Feeding America */

const fmtN = (n: number) => n.toLocaleString("en-US");
function big(n: number): string {
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, "") + " million";
  if (n >= 1e4) return fmtN(Math.round(n / 1000) * 1000);
  return fmtN(Math.round(n / 100) * 100);
}

export default function WhyStats() {
  const mounted = useHydrated();
  const [p, setP] = useState(4);
  const [metric, setMetric] = useState(false);

  const n = Math.round((BUILDINGS * p) / 100);
  const extraLbs = Math.max(0, n - DONATING) * LBS_PER_BUILDING;
  const amount = metric ? big(extraLbs * 0.45359237) + " kg" : big(extraLbs) + " lbs";
  const mealsSaved = big(extraLbs / LBS_PER_MEAL);
  const today = p <= 4;

  return (
    <>
      <div className="statband" id="statband">
        <div className="grid">
          <div className="cell">
            <p className="figure fig" id="statMeals">
              {fmtN(MEALS_A_DAY)}
            </p>
            <p className="cap">school meals served every day in NYC</p>
          </div>
          <div className="cell">
            <p className="figure fig" id="statPct">
              {p + "%"}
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
          <div className="cell">
            <p className="figure fig" id="statSchools">
              {DELIVERING_COUNT}
            </p>
            <p className="cap">Partner Schools</p>
          </div>
        </div>
      </div>
      <p className="stat-cite">
        Sources:{" "}
        <a
          href="https://comptroller.nyc.gov/reports/review-of-schools-food-donation-and-composting-efforts/"
          target="_blank"
          rel="noopener"
        >
          NYC Comptroller, FY25
        </a>{" "}
        ({DONATING} of the {fmtN(BUILDINGS)} buildings that serve school food donated it). The
        slider is an estimate: it assumes each added building saves about {fmtN(LBS_PER_BUILDING)}{" "}
        lbs of food a year, the average a school recovered in its first year of share tables in a{" "}
        <a
          href="https://www.medrxiv.org/content/10.1101/2025.06.23.25330059v1.full"
          target="_blank"
          rel="noopener"
        >
          2025 study of six Midwestern states
        </a>{" "}
        (preprint), and counts {LBS_PER_MEAL} lbs as one meal (Feeding America).
      </p>
    </>
  );
}
