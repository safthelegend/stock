import FoodRow from "@/components/site/FoodRow";
import StickerBox from "@/components/partners/StickerBox";
import Footer from "@/components/site/Footer";
import Nav from "@/components/site/Nav";
import PageSetup from "@/components/site/PageSetup";
import SiteEffects from "@/components/site/SiteEffects";
import SiteLink from "@/components/site/SiteLink";
import { logoVar } from "@/lib/data/emblems";
import { PARTNER_ORGS, PRESS, schoolLogo, type EndorseCard } from "@/lib/data/partners";
import { RECEIVING_SITES, SITES, type ReceivingSite } from "@/lib/data/sites";
import type { Metadata } from "next";
import type { CSSProperties } from "react";

const OG_ALT =
  "Stock The Block: reducing in-school food waste, one meal at a time. Built by students, for the people.";
const OG = "https://stocktheblock.com/og-image.png?v=2";

export const metadata: Metadata = {
  title: { absolute: "Partners & Press: Stock The Block" },
  alternates: { canonical: "/partners" },
  description:
    "The schools, food banks, community fridges and organizations Stock The Block works with, and where we have been in the press.",
  openGraph: {
    title: "Partners & Press: Stock The Block",
    images: [{ url: OG, width: 1200, height: 630, alt: OG_ALT }],
  },
  twitter: { card: "summary_large_image", images: OG },
};

/* The school and delivery-site lists come from the one set of records in
   lib/data/sites.ts, so this page can't drift from the map or the home page. */
const SCHOOL_ROWS = SITES.filter((s) => s.status === "active")
  .sort((a, b) => (a.joined ?? 0) - (b.joined ?? 0))
  .map((s) => ({
    name: s.name,
    meta: s.borough + (s.dropoffs ? " · delivers to " + s.dropoffs.join(" and ") : ""),
    logo: schoolLogo(s.name),
  }));
/* Every delivery site gets its type in parentheses, unless its name already
   says "fridge" (no "Classon Community Fridge (fridge)"). Sites with a group,
   like North Brooklyn Mutual Aid's fridges, go in that group's own list under
   the main one, with their street address. */
const NBKMA = "North Brooklyn Mutual Aid";
const siteRow = (s: ReceivingSite) => ({
  name: s.type === "fridge" && /fridge/i.test(s.name) ? s.name : s.name + " (" + s.type + ")",
  meta: s.address ? s.address + " · " + s.borough : s.borough,
  logo: "",
});
const DELIVERING = RECEIVING_SITES.filter((s) => s.status === "active");
const FRIDGE_ROWS = DELIVERING.filter((s) => !s.group).map(siteRow);
const NBKMA_ROWS = DELIVERING.filter((s) => s.group === NBKMA).map(siteRow);

/* The packing list on the cover counts what's actually on the page. */
const PACKING = [
  {
    href: "#organizations",
    label: "Organizations",
    count: PARTNER_ORGS.length,
    key: "organizations",
  },
  { href: "#schools", label: "Schools", count: SCHOOL_ROWS.length, key: "schools" },
  {
    href: "#fridges",
    label: "Delivery sites",
    count: FRIDGE_ROWS.length + NBKMA_ROWS.length,
    key: "fridges",
  },
  { href: "#press", label: "Press", count: PRESS.length, key: "press" },
];

function Card({ c }: { c: EndorseCard }) {
  const mark = <span className={"endorse-mark " + c.mark} aria-hidden="true" />;
  return (
    <article className="endorse-card">
      {c.logoHref ? (
        <a
          className="endorse-logo"
          href={c.logoHref}
          target="_blank"
          rel="noopener"
          aria-label={c.logoLabel}
        >
          {mark}
        </a>
      ) : (
        <div className="endorse-logo">{mark}</div>
      )}
      <div className="endorse-body">
        {/* The section heading already says Partner or Press. */}
        {c.kicker === "Endorsement" && <p className="endorse-kicker">{c.kicker}</p>}
        <h3 className="endorse-name">{c.name}</h3>
        <p className="endorse-text">{c.text}</p>
        {c.link && (
          <a className="doc-toggle endorse-link" href={c.link.href} target="_blank" rel="noopener">
            {c.link.text}
          </a>
        )}
      </div>
    </article>
  );
}

function Row({ name, meta, logo }: { name: string; meta: string; logo: string }) {
  return (
    <li>
      {logo ? (
        <span className="pt-stk" aria-hidden="true">
          <span className="pt-logo" style={{ "--logo": logoVar({ logo }) } as CSSProperties} />
        </span>
      ) : (
        <span className="pt-stk is-fridge" aria-hidden="true">
          <svg
            viewBox="0 0 30 30"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="7" y="3" width="16" height="24" rx="3" />
            <path d="M7 12h16M11 7v2.5M11 16v4" />
          </svg>
        </span>
      )}
      <div>
        <p className="pt-name">{name}</p>
        <p className="pt-meta">{meta}</p>
      </div>
    </li>
  );
}

export default function PartnersPage() {
  return (
    <>
      <PageSetup
        sheets={["site", "mainpage", "design", "cardboard"]}
        lateCss="app/partners/partners-late.css"
        bodyClass="has-cover"
        bodyAttrs={{ "data-cover": "mint" }}
      />
      <a className="skip-link" href="#top">
        Skip to content
      </a>
      <Nav current="partners" />

      <main>
        <header id="top" className="cover pt-cover" aria-labelledby="ptHd" data-no-anchor="">
          <div className="wrap">
            <div className="cover-grid">
              <div className="cover-copy">
                <h1 className="cover-title" id="ptHd">
                  Stock The Block only works because other people say yes.
                </h1>
                <ul className="packing" aria-label="On this page">
                  {PACKING.map((p) => (
                    <li key={p.key}>
                      <a href={p.href}>
                        <span className="pk-l">{p.label}</span>
                        <span className="pk-dots" aria-hidden="true" />
                        <b className="pk-n" data-count={p.key}>
                          {p.count}
                        </b>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              <StickerBox />
            </div>
          </div>
        </header>

        <section id="organizations" className="pt-sec" aria-labelledby="orgsHd">
          <div className="wrap">
            <h2 id="orgsHd">Partner organizations</h2>
            <FoodRow list={["orange", "milk", "apple"]} />
            <p className="pt-lede">Nonprofits that back our work.</p>
            <div className="endorse-grid">
              {PARTNER_ORGS.map((c) => (
                <Card key={c.name} c={c} />
              ))}
            </div>
          </div>
        </section>

        <section id="schools" className="pt-sec" aria-labelledby="schoolsHd">
          <div className="wrap">
            <h2 id="schoolsHd">Partner schools</h2>
            <FoodRow list={["juice", "carrot", "banana"]} />
            <p className="pt-lede">
              Schools where students are collecting and delivering food now, in the order they
              joined.
            </p>
            <ul className="pt-list" id="ptSchools">
              {SCHOOL_ROWS.map((r) => (
                <Row key={r.name} {...r} />
              ))}
            </ul>
          </div>
        </section>

        <section id="fridges" className="pt-sec" aria-labelledby="fridgesHd">
          <div className="wrap">
            <h2 id="fridgesHd">Where the food goes</h2>
            <FoodRow list={["milk", "apple", "orange"]} />
            <p className="pt-lede">
              The community fridges and food pantries our schools deliver to.
            </p>
            <ul className="pt-list" id="ptFridges">
              {FRIDGE_ROWS.map((r) => (
                <Row key={r.name} {...r} />
              ))}
            </ul>
            <h3 className="pt-group" id="nbkmaHd">
              {NBKMA}
            </h3>
            <p className="pt-group-lede">
              Community fridges run by North Brooklyn Mutual Aid in Greenpoint and Williamsburg.
            </p>
            <ul className="pt-list" id="ptNbkma" aria-labelledby="nbkmaHd">
              {NBKMA_ROWS.map((r) => (
                <Row key={r.name} {...r} />
              ))}
            </ul>
          </div>
        </section>

        <section id="press" className="pt-sec" aria-labelledby="pressHd">
          <div className="wrap">
            <h2 id="pressHd">Press</h2>
            <FoodRow list={["banana", "juice", "carrot"]} />
            <p className="pt-lede">Where we’ve been published or covered.</p>
            <div className="endorse-grid">
              {PRESS.map((c) => (
                <Card key={c.name} c={c} />
              ))}
            </div>
          </div>
        </section>

        <section className="pt-cta" aria-labelledby="ctaHd">
          <div className="wrap">
            <div>
              <h2 id="ctaHd">Want to work with us?</h2>
              <p>
                We’re looking for more schools, food banks and community fridges, and we’re glad to
                talk to press. Tell us who you are and we’ll get back to you.
              </p>
            </div>
            <SiteLink href="/work-with-us#join" className="pt-cta-btn">
              Get in touch
            </SiteLink>
          </div>
        </section>
      </main>

      <Footer current="partners" />
      <SiteEffects />
    </>
  );
}
