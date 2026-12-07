"use client";
/* The lbs/°F <-> kg/°C switch (site.js initUnits with a #unitToggle).
   No old page shows it, but the machinery is kept: with this on the page a
   saved metric choice is honoured; without it everything stays lbs / °F.
   Hides itself when nothing on the page is convertible. */
import { useEffect, useState } from "react";
import { UNIT_KEY, renderUnits, setUnitToggleOn, unitMode, type UnitMode } from "@/lib/stb/effects";

export default function UnitToggle({ className }: { className?: string }) {
  const [mode, setMode] = useState<UnitMode>("imperial");
  const [hidden, setHidden] = useState(false);
  const [status, setStatus] = useState("");
  useEffect(() => {
    setUnitToggleOn(true);
    if (!document.querySelector("[data-lbs]") && !document.querySelector("[data-degf]")) setHidden(true);
    setMode(unitMode());
    renderUnits();
    return () => { setUnitToggleOn(false); renderUnits(); };
  }, []);
  const metric = mode === "metric";
  return (
    <>
      <button id="unitToggle" type="button" className={className} hidden={hidden}
        aria-label={"Units: " + (metric ? "kilograms and Celsius" : "pounds and Fahrenheit") + ". Switch to " + (metric ? "pounds and Fahrenheit" : "kilograms and Celsius") + "."}
        onClick={() => {
          const next: UnitMode = metric ? "imperial" : "metric";
          try { localStorage.setItem(UNIT_KEY, next); } catch { /* */ }
          setMode(next); renderUnits();
          setStatus(next === "metric" ? "Kilograms and Celsius" : "Pounds and Fahrenheit");
        }}>
        {metric ? "kg · °C" : "lbs · °F"}
      </button>
      <p id="unitStatus" className="vh" role="status" aria-live="polite">{status}</p>
    </>
  );
}
