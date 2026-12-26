import DocActions from "@/components/getting-started/DocActions";
import DocDisclosure from "@/components/getting-started/DocDisclosure";
import GettingStartedEffects from "@/components/getting-started/GettingStartedEffects";
import KitArt from "@/components/getting-started/KitArt";
import StepList from "@/components/getting-started/StepList";
import CardboardBox from "@/components/site/CardboardBox";
import Footer from "@/components/site/Footer";
import Icon from "@/components/site/Icon";
import Nav from "@/components/site/Nav";
import PageSetup from "@/components/site/PageSetup";
import SiteEffects from "@/components/site/SiteEffects";
import SiteLink from "@/components/site/SiteLink";
import {
  FIRMWARE_README_URL,
  GS_KIT,
  GS_PALETTE,
  GS_STEPS,
  INTAKE_CHECKLIST,
} from "@/lib/data/gettingStarted";
import { LOGGER_DIAGRAM } from "@/lib/data/kitArt";
import { DELIVERING_COUNT, numberWord, SITES } from "@/lib/data/sites";
import type { Metadata } from "next";

const OG_IMAGE = "https://stocktheblock.com/og-image.png?v=2";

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

function TwoLines({ a, b }: { a: string; b: string }) {
  return (
    <>
      <span className="mask-l">
        <span data-line="">{a}</span>
      </span>{" "}
      <span className="mask-l">
        <span data-line="">{b}</span>
      </span>
    </>
  );
}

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

      <header id="top" className="cover gs-cover" aria-labelledby="gsHd" data-no-anchor="">
        <div className="wrap">
          <div className="cover-grid">
            <div className="cover-copy">
              <p className="cover-kicker">Getting started</p>
              <h1 className="cover-title" id="gsHd">
                Starting this at your school is <em>a route</em>, not a signup.
              </h1>
              <p className="cover-line">
                This is an operational commitment: a walkable route to a receiving partner, a
                student team that shows up on schedule, and a log someone checks. Nothing happens
                automatically once you submit a form.
              </p>
              <div className="cover-actions">
                <a className="cover-btn" href="#join-cta">
                  Get in touch
                </a>{" "}
                <a className="cover-btn ghost" href="#documents">
                  See the source documents
                </a>
              </div>
            </div>
            <div className="cover-art gs-art" id="kitArt">
              <div className="gs-body">
                <CardboardBox
                  as="div"
                  id="kitBox"
                  tone="green"
                  boxClassName="bx-main"
                  label="The Stock The Block mascot, a cardboard box, opening up to show what you need before the first pickup: people, a route, a partner site and the logger"
                />
                {GS_KIT.map((k) => (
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
        <p className="eyebrow" data-reveal="">
          The sequence
        </p>
        <h2 className="hd" data-mask="" style={{ marginBottom: "40px", maxWidth: "640px" }}>
          <TwoLines a="Five things, roughly" b="in this order." />
        </h2>
        <StepList steps={GS_STEPS} />
      </section>

      <section id="cadence" className="gs-sec">
        <div className="wrap" style={{ paddingTop: "88px", paddingBottom: "88px" }}>
          <p className="eyebrow" data-reveal="">
            Pickup cadence
          </p>
          <h2 className="hd" data-mask="" style={{ marginBottom: "24px", maxWidth: "640px" }}>
            <TwoLines a="Start at whatever cadence" b="you can actually keep." />
          </h2>
          <div className="gs-cad-body">
            <p className="body-p" style={{ margin: "0 0 16px", maxWidth: "64ch" }}>
              Daily pickups are the mature end-state, not the entry requirement. Start at whatever
              cadence you can sustain; once or twice a week is a legitimate starting point.
            </p>
            <p className="body-p" style={{ margin: "0 0 16px", maxWidth: "64ch" }}>
              Consistency is what a receiving partner is evaluating in those first weeks. A route
              that shows up every Tuesday earns the trust that makes daily pickups possible later; a
              daily commitment that collapses in three weeks costs more than it earns.
            </p>
            <p className="body-p" style={{ margin: 0, maxWidth: "64ch" }}>
              Scale the schedule up after the first ten or so pickups have gone cleanly, not before.
            </p>
          </div>
        </div>
      </section>

      <section id="needs" className="gs-sec">
        <div className="wrap" style={{ paddingTop: "88px", paddingBottom: "88px" }}>
          <p className="eyebrow" data-reveal="">
            What you&apos;ll need
          </p>
          <h2 className="hd" data-mask="" style={{ marginBottom: "32px", maxWidth: "640px" }}>
            <TwoLines a="Four things, before" b="the first pickup." />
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

      <section id="documents" className="gs-sec">
        <div className="wrap" style={{ paddingTop: "88px", paddingBottom: "88px" }}>
          <p className="eyebrow" data-reveal="">
            Source documents
          </p>
          <h2 className="hd" data-mask="" style={{ marginBottom: "32px", maxWidth: "640px" }}>
            <TwoLines a="Everything we use" b="is yours to copy." />
          </h2>
          <div className="cards-grid docs-grid">
            <div className="card" id="doc-build">
              <p className="kicker">
                <Icon name="ruler" />
                Logger firmware
              </p>
              <p className="body">
                The logger sketch overview, probe calibration and wiring for the unit under
                &quot;the instruments.&quot;
              </p>
              <p className="meta">The student build team.</p>
              <div className="doc-actions" style={{ marginTop: "14px" }}>
                <a
                  className="doc-download"
                  href={FIRMWARE_README_URL}
                  download="stock-the-block-firmware-readme.md"
                >
                  Download firmware-readme.md
                </a>
              </div>
            </div>
            <DocDisclosure
              id="doc-intake"
              className="card"
              label="Read the checklist"
              head={
                <>
                  <p className="kicker">
                    <Icon name="clipboard-list" />
                    Intake workflow
                  </p>
                  <p className="body">
                    How a receiving site confirms a delivery and closes out the manifest line.
                  </p>
                  <p className="meta">Pantry staff and volunteers.</p>
                </>
              }
            >
              <div className="doc-inner">
                <pre className="doc-text mono" id="docIntake">
                  {INTAKE_CHECKLIST}
                </pre>
                <DocActions
                  text={INTAKE_CHECKLIST}
                  filename="stock-the-block-intake-workflow.txt"
                />
              </div>
            </DocDisclosure>
          </div>
        </div>
      </section>

      <section id="tech-spec" className="gs-sec">
        <div className="wrap" style={{ paddingTop: "56px", paddingBottom: "56px" }}>
          <p className="eyebrow" data-reveal="">
            Open tech spec
          </p>
          <h2 className="hd" data-mask="" style={{ marginBottom: "16px", maxWidth: "640px" }}>
            <TwoLines a="The hardware, for anyone" b="who wants to build one." />
          </h2>
          <p className="body-p" data-reveal="" style={{ margin: "0 0 28px" }}>
            You do not need to read this to partner with us — it is here so a build team can copy
            the logger without asking us for anything.
          </p>
          <DocDisclosure
            id="techSpec"
            className="disclosure"
            attrs={{ "data-disclosure": "" }}
            label="Show the logger diagram"
            panelId="techSpecPanel"
          >
            <div>
              <div style={{ paddingTop: "18px", maxWidth: "760px" }}>
                <div dangerouslySetInnerHTML={{ __html: LOGGER_DIAGRAM }} />
              </div>
            </div>
          </DocDisclosure>
        </div>
      </section>

      <section id="join-cta" className="gs-cta" aria-labelledby="ctaHd">
        <div className="wrap">
          <div>
            <h2 id="ctaHd">Ready to bring this to your building?</h2>
            <p>
              Tell us who you are on the sign-up form and we&apos;ll follow up with the playbook for
              your role.
            </p>
            <p className="gs-cta-note">
              <CardboardBox className="gs-cta-mini" faceOnly tone="green" aria-hidden="true" />
              <span>
                Student-run. Publicly logged.
                <br />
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
          <p className="eyebrow">School sites</p>
          <p className="body-p" style={{ margin: "0 0 32px", maxWidth: "62ch", fontSize: "17px" }}>
            Every school below carries an explicit status.{" "}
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
            Planned schools have not agreed to anything, and listing one here is not a claim that
            they have.
          </p>
        </div>
      </section>

      <Footer current="getting-started" />
      <GettingStartedEffects />
      <SiteEffects
        reveals
        progress
        anchors
        sectionHighlight
        units
        offline
        palette
        extra={GS_PALETTE}
      />
    </>
  );
}
