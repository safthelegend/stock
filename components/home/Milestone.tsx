"use client";

import FoodSticker, { type Food } from "@/components/site/FoodSticker";
import { isReduced } from "@/lib/stb/motion";
import { useEffect, useState, type CSSProperties } from "react";

/* 4,000 pounds: a one-time celebration. The first time this browser sees the
   live total at 4,000 or more, lunch rains down once and a ticket marks it.
   With reduced motion there's only the ticket. It's never shown again. */

const PARTY_AT = 4000;
/** Past this it's old news, so newcomers aren't shown it. */
const PARTY_UNTIL = 5000;
const SEEN = "stb-party-4000";
/** HeroBox listens for this and pops its lid. */
export const POP_EVENT = "stb-pop";

const FOODS: Food[] = ["apple", "milk", "banana", "orange", "carrot", "juice"];
const COLORS = ["#ffd04a", "#c94438", "#8aa9e0", "#ecf3e1", "#86b255"];
/* Spread by the golden ratio, so it looks scattered but never clumps. */
const spot = (i: number) => (i * 61.8) % 100;

export default function Milestone({ lbs }: { lbs: number | null }) {
  const [on, setOn] = useState(false);
  const [rain, setRain] = useState(false);

  useEffect(() => {
    if (on || lbs === null || lbs < PARTY_AT || lbs >= PARTY_UNTIL) return;
    // Once the scale has rolled up to it.
    const t = setTimeout(() => {
      try {
        if (localStorage.getItem(SEEN)) return;
        localStorage.setItem(SEEN, "1");
      } catch {
        return; // can't remember it, so don't risk showing it every visit
      }
      setOn(true);
      if (!isReduced()) {
        setRain(true);
        dispatchEvent(new Event(POP_EVENT));
      }
    }, 1700);
    return () => clearTimeout(t);
  }, [lbs, on]);
  useEffect(() => {
    if (!rain) return;
    const t = setTimeout(() => setRain(false), 6000);
    return () => clearTimeout(t);
  }, [rain]);

  if (!on) return null;
  return (
    <>
      {rain && (
        <div className="party" aria-hidden="true">
          {Array.from({ length: 54 }, (_, i) => (
            <span
              key={i}
              className={i % 3 ? "party-bit" : "party-food"}
              style={
                {
                  left: spot(i) + "%",
                  background: i % 3 ? COLORS[i % COLORS.length] : undefined,
                  "--t": 2600 + ((i * 397) % 1500) + "ms",
                  "--w": ((i * 211) % 1500) + "ms",
                  "--spin": (i % 2 ? 1 : -1) * (180 + ((i * 53) % 360)) + "deg",
                } as CSSProperties
              }
            >
              {i % 3 === 0 && <FoodSticker food={FOODS[(i / 3) % FOODS.length]} />}
            </span>
          ))}
        </div>
      )}
      <div className="party-ticket ticket" role="status">
        <p>
          <b>4,000 pounds!</b> That’s how much school food has skipped the trash. Thank you.
        </p>
        <button type="button" aria-label="Close" onClick={() => setOn(false)}>
          ×
        </button>
      </div>
    </>
  );
}
