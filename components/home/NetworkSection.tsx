import { DROPOFFS } from "@/lib/data/dropoffs";
import SiteLink from "@/components/site/SiteLink";
import { SITES } from "@/lib/data/sites";
import NetworkMap from "./NetworkMap";

/* "9 partner schools delivering, 1 more planned." Counted from the same
   table the map and the full list read, so the numbers can never drift. */
function sitesSummaryText(): string {
  const n = (k: string) => SITES.filter((s) => s.status === k).length;
  const parts: [number, string][] = [
    [n("active"), n("active") === 1 ? " partner school delivering" : " partner schools delivering"],
    [n("conversation"), " in talks"],
    [n("target"), " more planned"],
  ];
  return (
    parts
      .filter((p) => p[0])
      .map((p) => p[0] + p[1])
      .join(", ") + ". "
  );
}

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
            Pins show our partner schools and the community fridges they fill. Darker areas have
            more residents on SNAP. Press play to see how it grew.
          </p>
        </header>
        <NetworkMap
          summary={
            <p className="sites-summary" id="sitesSummary">
              {sitesSummaryText()}
              <SiteLink href="/getting-started#sites">See the full list</SiteLink>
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
