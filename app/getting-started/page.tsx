import GettingStartedEffects from "@/components/getting-started/GettingStartedEffects";
import KitArt from "@/components/getting-started/KitArt";
import StepList from "@/components/getting-started/StepList";
import CardboardBox from "@/components/site/CardboardBox";
import Footer from "@/components/site/Footer";
import Nav from "@/components/site/Nav";
import PageSetup from "@/components/site/PageSetup";
import SiteEffects from "@/components/site/SiteEffects";
import SiteLink from "@/components/site/SiteLink";
import { GS_KIT, GS_PALETTE, GS_STEPS } from "@/lib/data/gettingStarted";
import { DELIVERING_COUNT, numberWord, SITES } from "@/lib/data/sites";
import type { Metadata } from "next";

const OG_IMAGE = "https://stocktheblock.com/og-image.png?v=3";

export const metadata: Metadata = {
  title: { absolute: "Getting started: Stock The Block" },
  alternates: { canonical: "/getting-started" },
  description:
    "What starting Stock The Block at your school actually looks like: the sequence, the pickup cadence, and what you'll need before the first run.",
  openGraph: {
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Stock The Block: reducing in-school food waste, one meal at a time. Built by students, for the people.",
      },
    ],
  },
  twitter: { card: "summary_large_image", images: OG_IMAGE },
};

/* "School sites": every school with its status (lib/data/sites). */
const capitalize = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
const TIERS = [
  { label: "Delivering", sites: SITES.filter((s) => s.status === "active") },
  { label: "Planned", sites: SITES.filter((s) => s.status === "target") },
];

export default function GettingStartedPage() {
  return (
    <>
      <PageSetup
        sheets={["site", "design", "cardboard"]}
        css="app/getting-started/getting-started.css"
        lateCss="app/getting-started/getting-started-late.css"
        bodyClass="has-cover"
        bodyAttrs={{ "data-cover": "kraft" }}
      />
      <a className="skip-link" href="#top">
        Skip to content
      </a>
      <Nav current="getting-started" />

      <header id="top" className="cover gs-cover" aria-labelledby="gsHd">
        <div className="wrap">
          <div className="cover-grid">
            <div className="cover-copy">
              <h1 className="cover-title" id="gsHd">
                Start this at your school.
              </h1>
              <p className="cover-line">
                You need a community fridge close enough to walk to, two or three students who show
                up every week, and someone to log each box. We give you the temperature sensor.
              </p>
              <div className="cover-actions">
                <a className="cover-btn" href="#join-cta">
                  Get in touch
                </a>{" "}
                <a className="cover-btn ghost" href="#sequence">
                  See the five steps
                </a>
              </div>
            </div>
            <div className="cover-art gs-art" id="kitArt">
              <div className="gs-body">
                <CardboardBox
                  as="div"
                  id="kitBox"
                  tone="green"
                  items="apple milk banana"
                  boxClassName="bx-main"
                  label="The Stock The Block mascot, a cardboard box, open and full of food, with a route map, a community fridge and a temperature sensor around it"
                />
                {GS_KIT.filter((k) => k.key !== "people").map((k) => (
                  <span
                    className="gs-item"
                    key={k.key}
                    aria-hidden="true"
                    style={
                      {
                        "--x": k.pos.x,
                        "--y": k.pos.y,
                        "--w": k.pos.w,
                        "--r": k.pos.r,
                      } as React.CSSProperties
                    }
                  >
                    <KitArt name={k.key} patternId="gsAwn" /> <b className="gs-tag">{k.name}</b>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </header>

      <section
        id="sequence"
        className="wrap gs-sec"
        style={{ paddingTop: "88px", paddingBottom: "72px" }}
      >
        <h2 className="hd" style={{ marginBottom: "40px", maxWidth: "640px" }}>
          Five steps
        </h2>
        <StepList steps={GS_STEPS} />
      </section>

      <section id="cadence" className="gs-week">
        <div className="wrap">
          <div>
            <h2>Start with once a week</h2>
            <p>
              Once or twice a week is plenty to begin with. Pick days your team can really make.
              Going every Tuesday all year beats going every day for three weeks.
            </p>
            <p>Once your first ten pickups have gone well, add another day.</p>
          </div>
          <ol aria-hidden="true">
            {["Mon", "Tue", "Wed", "Thu", "Fri"].map((d) => (
              <li key={d} className={d === "Tue" ? "is-on" : undefined}>
                <b>{d}</b>
                {d === "Tue" && <CardboardBox tone="green" open items="apple milk banana" />}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="needs" className="gs-sec">
        <div className="wrap" style={{ paddingTop: "88px", paddingBottom: "88px" }}>
          <h2 className="hd" style={{ marginBottom: "32px", maxWidth: "640px" }}>
            What you’ll need
          </h2>
          <ul className="gs-needs">
            {GS_KIT.map((k) => (
              <li key={k.key}>
                <span className="gs-need-art" aria-hidden="true">
                  <KitArt name={k.key} patternId="gsAwn2" />
                </span>
                <span>
                  <b className="gs-need-name">{k.name}</b>
                  <span className="gs-need-body">{k.need}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="join-cta" className="gs-cta" aria-labelledby="ctaHd">
        <div className="wrap">
          <div>
            <h2 id="ctaHd">Bring it to your school</h2>
            <p>Fill out the sign-up form and we’ll send you what you need for your role.</p>
            <p className="gs-cta-note">
              <CardboardBox className="gs-cta-mini" faceOnly tone="green" aria-hidden="true" />
              <span>
                Delivering now from {numberWord(DELIVERING_COUNT)} partner schools in NYC and Long
                Island.
              </span>
            </p>
          </div>
          <SiteLink href="/work-with-us?as=school#join" className="gs-cta-btn">
            Go to the sign-up form
          </SiteLink>
        </div>
      </section>

      <section aria-label="School sites" id="sites" className="gs-sec gs-sites">
        <div className="wrap" style={{ paddingTop: "56px", paddingBottom: "56px" }}>
          <h2 className="hd" style={{ marginBottom: "14px" }}>
            Which schools are in
          </h2>
          <p className="body-p" style={{ margin: "0 0 32px", maxWidth: "62ch", fontSize: "17px" }}>
            {capitalize(numberWord(TIERS[0].sites.length))}{" "}
            {TIERS[0].sites.length === 1 ? "is" : "are"} delivering now, and{" "}
            {numberWord(TIERS[1].sites.length)} more {TIERS[1].sites.length === 1 ? "is" : "are"}{" "}
            planned.
          </p>
          <div className="sites">
            {TIERS.map((t) => (
              <div className="tier" key={t.label}>
                <p className="tier-label">
                  {t.label} <span className="count">{t.sites.length}</span>
                </p>
                <ul>
                  {t.sites.map((s) => (
                    <li key={s.name}>
                      {s.name} <span className="boro">{s.borough}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p
            className="cite"
            style={{
              fontSize: "13px",
              color: "var(--text-secondary)",
              margin: "28px 0 0",
              paddingTop: "14px",
              borderTop: "1px solid var(--line-soft)",
              maxWidth: "62ch",
            }}
          >
            Planned schools haven’t agreed to anything yet.
          </p>
        </div>
      </section>

      <Footer current="getting-started" />
      <GettingStartedEffects />
      <SiteEffects units offline palette extra={GS_PALETTE} />
    </>
  );
}
