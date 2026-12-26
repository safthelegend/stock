import FoodRow from "@/components/site/FoodRow";
import CardboardBox from "@/components/site/CardboardBox";
import Footer from "@/components/site/Footer";
import Nav from "@/components/site/Nav";
import PageSetup from "@/components/site/PageSetup";
import SiteEffects from "@/components/site/SiteEffects";
import SiteLink from "@/components/site/SiteLink";
import ColdChain from "@/components/tracking/ColdChain";
import TrackingCover from "@/components/tracking/TrackingCover";
import TrackSteps from "@/components/tracking/TrackSteps";
import TrackTotal from "@/components/tracking/TrackTotal";
import { TRK_STEPS, type TrkRun } from "@/lib/data/tracking";
import { TRK_FRIDGE_SVG, TRK_STREET_HTML } from "@/lib/data/trackingArt";
import type { Metadata } from "next";

const OG_IMAGE = "https://stocktheblock.com/og-image.png?v=2";

export const metadata: Metadata = {
  title: { absolute: "How we track every box: Stock The Block" },
  alternates: { canonical: "/tracking" },
  description:
    "The four steps every box of recovered school food takes, from a school to a community fridge to our public delivery log.",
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

function Runs({ runs }: { runs: TrkRun[] }) {
  return (
    <>
      {runs.map((r, i) =>
        typeof r === "string" ? (
          r
        ) : "degF" in r ? (
          <span key={i} data-degf={String(r.degF)}></span>
        ) : "code" in r ? (
          <code key={i}>{r.code}</code>
        ) : (
          <SiteLink key={i} href={r.href}>
            {r.text}
          </SiteLink>
        ),
      )}
    </>
  );
}

export default function TrackingPage() {
  const steps = TRK_STEPS.map((s, i) => ({
    scene: s.scene,
    copy: (
      <>
        <p className="trk-num">Step {i + 1}</p>
        <h2>{s.title}</h2>
        <p>
          <Runs runs={s.body} />
        </p>
        <ul className="trk-facts">
          {s.facts.map((f, j) => (
            <li key={j}>
              <Runs runs={f} />
            </li>
          ))}
        </ul>
        {s.note && <p className="trk-note">{s.note}</p>}
      </>
    ),
  }));
  return (
    <>
      <PageSetup
        sheets={["site", "scenes", "design", "cardboard"]}
        css="app/tracking/food-safety.css"
        lateCss="app/tracking/tracking-late.css"
        bodyClass="has-cover"
        bodyAttrs={{ "data-cover": "sky" }}
      />
      <a className="skip-link" href="#top">
        Skip to content
      </a>
      <Nav current="tracking" />

      <header id="top" className="cover trk-cover" aria-labelledby="trkHd" data-no-anchor="">
        <div className="wrap">
          <div className="cover-grid">
            <div className="cover-copy">
              <h1 className="cover-title" id="trkHd">
                Every box takes the same <em>four steps</em>.
              </h1>
              <p className="cover-line">
                From a school to a community fridge. Here’s each one, and how it ends up on the
                public record.
              </p>
              <div className="cover-actions">
                <a className="cover-btn" href="#step-1">
                  Follow a box
                </a>{" "}
                <SiteLink className="cover-btn ghost" href="/log">
                  See every delivery
                </SiteLink>
              </div>
            </div>
            <div
              className="cover-art trk-art"
              id="trkArt"
              role="img"
              aria-label="The Stock The Block box walks down the sidewalk from a school to a community fridge, then opens its lid to show the food inside."
            >
              <div className="trk-street">
                <div className="trk-strip" dangerouslySetInnerHTML={{ __html: TRK_STREET_HTML }} />
              </div>
              <i className="trk-shadow"></i>
              <svg className="trk-legs" viewBox="0 0 420 90" aria-hidden="true">
                <g className="leg-a">
                  <path className="ln" d="M98 14 V68" />
                  <path
                    className="shoe"
                    d="M78 80 Q78 62 96 62 H106 Q126 62 126 76 Q126 80 122 80 Z"
                  />
                </g>
                <g className="leg-b">
                  <path className="ln" d="M322 14 V68" />
                  <path
                    className="shoe"
                    d="M302 80 Q302 62 320 62 H330 Q350 62 350 76 Q350 80 346 80 Z"
                  />
                </g>
              </svg>
              <div className="trk-walker">
                <CardboardBox className="trk-box" tone="green" items="apple milk banana" />
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="trk-page">
        <TrackSteps steps={steps} />
        <section id="food-safety" className="fs" aria-labelledby="fsHd">
          <div className="wrap">
            <h2 id="fsHd">Food safety</h2>
            <FoodRow list={["milk", "juice", "orange"]} />
            <p className="fs-lede">
              Food safety is our top priority. Every box stays at <span data-degf="41"></span> or
              colder, from the school to the fridge. On this sample trip the box got too warm at the
              handoff; press <strong>Add ice pack</strong> to see how we keep it safe.
            </p>
            <ColdChain />
          </div>
        </section>
        <section className="trk-end" aria-label="Every box, so far" data-no-anchor="">
          <div className="wrap trk-end-in">
            <TrackTotal
              button={
                <SiteLink className="trk-end-btn" href="/log">
                  See every delivery
                </SiteLink>
              }
            />
            <div className="trk-end-art" aria-hidden="true">
              <i className="trk-ground"></i>
              <span className="trk-thing" dangerouslySetInnerHTML={{ __html: TRK_FRIDGE_SVG }} />
              <CardboardBox className="trk-end-box" tone="green" open items="apple milk banana" />
            </div>
          </div>
        </section>
      </main>

      <Footer current="tracking" />
      <TrackingCover />
      <SiteEffects progress anchors sectionHighlight units offline palette />
    </>
  );
}
