import { DROPOFFS } from "@/lib/data/dropoffs";
import SiteLink from "@/components/site/SiteLink";
import NetworkMap from "./NetworkMap";

/* Fridges with a delivery on the log, for the pins the route passes. */
const PINS = DROPOFFS.filter(
  (d, i, all) =>
    d.stocked && d.kind === "fridge" && all.findIndex((o) => o.stocked && o.area === d.area) === i,
).slice(0, 6);

export default function NetworkSection() {
  return (
    <section id="network" className="sec" aria-labelledby="mapHd">
      <div className="wrap">
        <header className="sec-head">
          <h2 className="sec-title" id="mapHd">
            Where we deliver
          </h2>
          <p className="sec-lede">
            Pins show our partner schools and the community fridges and food banks they bring food
            to. Darker areas have more residents on SNAP. Press play to see how it grew.
          </p>
        </header>
        <NetworkMap
          summary={
            <p className="sites-summary" id="sitesSummary">
              <SiteLink href="/getting-started#sites">See every school and its status</SiteLink>
            </p>
          }
        />
        <ul className="pins" aria-label="Some of the fridges we stock">
          {PINS.map((d) => (
            <li key={d.slug}>
              <SiteLink href="/fridges#fridges">{d.area}</SiteLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
