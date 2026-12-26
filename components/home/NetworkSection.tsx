import FoodRow from "@/components/site/FoodRow";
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

export default function NetworkSection() {
  return (
    <section id="network" className="sec" aria-labelledby="mapHd">
      <div className="wrap">
        <header className="sec-head">
          <h2 className="sec-title" id="mapHd">
            Where we deliver
          </h2>
          <p className="sec-lede">
            Darker areas have more residents on SNAP. Pins show our partner schools, the community
            fridges they deliver to, and the schools we’re talking to next. Press play to see how we
            got here and where it could go.
          </p>
          <FoodRow list={["milk", "apple", "carrot"]} />
        </header>
        <NetworkMap
          summary={
            <p className="sites-summary" id="sitesSummary">
              {sitesSummaryText()}
              <SiteLink href="/getting-started#sites">See the full list</SiteLink>
            </p>
          }
        />
      </div>
    </section>
  );
}
