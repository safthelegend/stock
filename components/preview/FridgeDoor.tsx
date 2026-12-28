"use client";

import { siteLabel } from "@/lib/data/dropoffs";
import { lbs } from "@/components/log/logData";
import { monthDay } from "@/components/home/LiveTracker";
import SiteLink from "@/components/site/SiteLink";
import { useLiveTracker } from "@/lib/hooks/useLiveTracker";
import { FOOD_ART, type Food } from "@/lib/stb/foods";

/* Tracker idea C: the community fridge's door, with the numbers on notes
   held up by the foods as magnets. */

function Magnet({ food }: { food: Food }) {
  return (
    <svg className="fd-mag" viewBox={FOOD_ART[food].viewBox.join(" ")} aria-hidden="true">
      <use href={"#food-" + food} {...box(food)} />
    </svg>
  );
}
function box(food: Food) {
  const [x, y, width, height] = FOOD_ART[food].viewBox;
  return { x, y, width, height };
}

export default function FridgeDoor() {
  const { totals, latest, failed, bumps } = useLiveTracker();
  return (
    <div className="fd">
      <span className="fd-roof" aria-hidden="true" />
      <div className="fd-body">
        <div className="fd-note is-big">
          <Magnet food="apple" />
          <p className="track-number">
            {totals ? Math.round(totals.lbs).toLocaleString("en-US") : <>&nbsp;</>}
            {totals && <small> lbs</small>}
          </p>
          <p className="track-label">
            {failed && !totals ? "The live numbers didn’t load" : "of food waste eliminated"}
          </p>
        </div>
        <span className="fd-seam" aria-hidden="true" />
        <div className="fd-low">
          {latest && (
            <div className="fd-note is-slip">
              <Magnet food="banana" />
              <p>
                <b>Last delivery: {monthDay(latest.date)}</b>
              </p>
              {latest.school && <p>From {latest.school}</p>}
              {latest.site && <p>To {siteLabel(latest.site)}</p>}
              {latest.weightLbs > 0 && <p>{lbs(latest.weightLbs)}</p>}
              <span key={bumps} className={"track-stamp" + (bumps ? " is-new" : "")}>
                Verified
              </span>
            </div>
          )}
          {totals && (
            <div className="fd-note is-small">
              <Magnet food="milk" />
              <p>
                <b>{totals.count.toLocaleString("en-US")}</b> verified deliveries
              </p>
              <SiteLink href="/log">See every one</SiteLink>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
