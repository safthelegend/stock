import SiteLink from "@/components/site/SiteLink";
import { SITES } from "@/lib/data/sites";
import NetworkMap from "./NetworkMap";
import NetworkStatBand from "./NetworkStatBand";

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
    <section id="network" className="sec" aria-labelledby="whyHd">
      <div className="wrap">
        <header className="sec-head">
          <h2 className="sec-title" id="whyHd">
            Our Why?
          </h2>
          <p className="sec-lede">
            Millions of pounds of edible school food go to waste each year while New Yorkers face
            food insecurity. As SNAP cuts threaten food access, Stock The Block bridges this gap by
            redirecting sealed, unopened surplus food to food pantries and community fridges.
          </p>
        </header>
        <NetworkStatBand />
        <p className="stat-cite">
          Sources:{" "}
          <a
            href="https://comptroller.nyc.gov/reports/review-of-schools-food-donation-and-composting-efforts/"
            target="_blank"
            rel="noopener"
          >
            NYC Comptroller, FY25
          </a>{" "}
          (67 of the 1,675 buildings that serve school food donated it). The slider is an estimate:
          it assumes each added building saves about 2,156 lbs of food a year, the average a school
          recovered in its first year of share tables in a{" "}
          <a
            href="https://www.medrxiv.org/content/10.1101/2025.06.23.25330059v1.full"
            target="_blank"
            rel="noopener"
          >
            2025 study of six Midwestern states
          </a>{" "}
          (preprint), and counts 1.2 lbs as one meal (Feeding America).
        </p>
        <p className="sec-note">
          Darker areas have more residents on SNAP. Pins show our partner schools, the community
          fridges they deliver to, and the schools we’re talking to next. Press play to see how we
          got here and where it could go.
        </p>

        <NetworkMap
          summary={
            <p className="sites-summary" id="sitesSummary">
              {sitesSummaryText()}
              <SiteLink href="/getting-started#sites">See the full list →</SiteLink>
            </p>
          }
        />
      </div>
    </section>
  );
}
