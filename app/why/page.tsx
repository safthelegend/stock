import FoodRow from "@/components/site/FoodRow";
import CardboardBox from "@/components/site/CardboardBox";
import Footer from "@/components/site/Footer";
import Nav from "@/components/site/Nav";
import PageSetup from "@/components/site/PageSetup";
import SiteEffects from "@/components/site/SiteEffects";
import SiteLink from "@/components/site/SiteLink";
import Snips from "@/components/why/Snips";
import WhyEffects from "@/components/why/WhyEffects";
import WhyStats from "@/components/why/WhyStats";
import { TORN_FILTERS, WHY_LIMITS, WHY_SOURCES } from "@/lib/data/why";
import type { Metadata } from "next";

const OG_IMAGE = "https://stocktheblock.com/og-image.png?v=3";

export const metadata: Metadata = {
  title: { absolute: "Why now: Stock The Block" },
  alternates: { canonical: "/why" },
  description:
    "Why a student food recovery network matters as SNAP is cut, and what it can and cannot do.",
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

function Src({ n }: { n: number }) {
  return (
    <sup>
      <a className="src-link" href={"#src-" + n}>
        {n}
      </a>
    </sup>
  );
}

export default function WhyPage() {
  return (
    <>
      <PageSetup
        sheets={["site", "design", "cardboard"]}
        css="app/why/why.css"
        lateCss="app/why/our-why.css"
        bodyClass="has-cover"
        bodyAttrs={{ "data-cover": "brown" }}
      />
      <a className="skip-link" href="#top">
        Skip to content
      </a>
      <Nav current="why" />

      <main>
        <header id="top" className="cover why-cover" aria-labelledby="whyHd" data-no-anchor="">
          <div className="wrap">
            <div className="cover-grid">
              <div className="cover-copy">
                <h1 className="cover-title" id="whyHd">
                  <span>Food help is being cut.</span>{" "}
                  <span className="hard">Here’s what we can and can’t do about it.</span>
                </h1>
                <p className="cover-line">
                  In 2025, Congress cut SNAP, the program many families use to buy groceries. We
                  can’t replace that help. What we can do is get good food that would be thrown out
                  to people who need it.
                </p>
              </div>
              <div className="cover-art why-art" id="cutArt">
                <div className="why-body">
                  <CardboardBox
                    as="div"
                    id="cutBox"
                    tone="green"
                    face="lost"
                    boxClassName="bx-main"
                    label="The Stock The Block mascot, a cardboard box with a tag hanging off it. As you scroll, scissors snip the tag's string, the tag drops. The box looks worried."
                  />
                  <svg
                    className="why-string"
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <line className="str-up" x1="69" y1="19.5" x2="70.6" y2="28" />
                    <line className="str-low" x1="70.6" y1="28" x2="72.4" y2="38" />
                  </svg>
                  <div className="tag-pin">
                    <p className="cut-tag">
                      <span className="cut-fig">$187 billion</span>
                      <span className="cut-cap">
                        cut from SNAP over ten years
                        <Src n={1} />
                      </span>
                    </p>
                  </div>
                  <Snips className="snips" />
                </div>
              </div>
            </div>
          </div>
        </header>

        <section
          id="whynow"
          style={{
            background: "var(--surface)",
            borderTop: "1px solid var(--line)",
            borderBottom: "1px solid var(--line)",
          }}
        >
          <div className="wrap pt-sec" style={{ paddingTop: "88px", paddingBottom: "88px" }}>
            <svg
              width="0"
              height="0"
              aria-hidden="true"
              focusable="false"
              style={{ position: "absolute" }}
            >
              <defs>
                {TORN_FILTERS.map((t) => (
                  <filter
                    key={t.id}
                    id={t.id}
                    x={t.box[0]}
                    y={t.box[1]}
                    width={t.box[2]}
                    height={t.box[3]}
                  >
                    <feTurbulence
                      type="fractalNoise"
                      baseFrequency={t.freq}
                      numOctaves="3"
                      seed={t.seed}
                      result="n"
                    />
                    <feDisplacementMap
                      in="SourceGraphic"
                      in2="n"
                      scale={t.scale}
                      xChannelSelector="R"
                      yChannelSelector="G"
                    />
                  </filter>
                ))}
              </defs>
            </svg>
            <div className="whynow-layout">
              <div className="whynow-col-left">
                <p className="eyebrow" data-reveal="">
                  The numbers
                </p>
                <h2 className="hd" data-mask="" style={{ marginBottom: 0, maxWidth: "520px" }}>
                  <span className="mask-l">
                    <span data-line="">SNAP is being cut.</span>
                  </span>{" "}
                  <span className="mask-l">
                    <span data-line="">This is how big the cut is.</span>
                  </span>
                </h2>
              </div>

              <div className="whynow-col-right">
                <div className="whynow-stats" data-reveal="">
                  <div className="whynow-stat ticket">
                    <p className="strip-term-fig">$187 billion</p>
                    <p className="strip-term-cap">cut from SNAP over ten years</p>
                    <p className="whynow-stat-source">
                      One Big Beautiful Bill Act, signed July 4, 2025 (CRS)
                      <Src n={1} />
                    </p>
                  </div>
                  <div className="whynow-stat ticket">
                    <p className="strip-term-fig">$9 billion</p>
                    <p className="strip-term-cap">
                      in new costs pushed onto states, for the first time ever
                    </p>
                    <p className="whynow-stat-source">
                      CBPP
                      <Src n={4} />
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* One bar for SNAP. Its orange end is the same share the old 168-dot
                chart marked (18 of 168), and it gets snipped off as you scroll. */}
            <div className="cutbar" id="cutBar">
              <div
                className="cutbar-track"
                role="img"
                aria-label="A long cardboard bar labelled SNAP. The orange stretch at its end, 18 parts in 168, is cut off and drops away. That piece is 4.5 million people."
              >
                <div className="cb-keep">
                  <span className="cb-tape">
                    <span className="cb-word">SNAP</span>
                  </span>
                </div>
                <div className="cb-ghost" aria-hidden="true"></div>
                <div className="cb-end">
                  <span className="cb-tape"></span>
                </div>
                <i className="cb-line" aria-hidden="true"></i>
                <i className="cb-slit" aria-hidden="true"></i>
                <Snips className="bar-snips" />
              </div>
              <div className="cutbar-floor">
                <p className="cutbar-cap">
                  4.5 million people
                  <Src n={8} />
                </p>
              </div>
            </div>

            <p className="body-p" data-reveal="" style={{ margin: 0, maxWidth: "62ch" }}>
              Starting October 1, 2026, the federal government will pay only 25 percent of the cost
              of running SNAP in each state, down from 50 percent.
              <Src n={10} />
            </p>

            <p className="body-p strip-close" data-reveal="" style={{ margin: 0 }}>
              To be clear: a benefit cut takes away money people use to buy food. Rescued food is a
              few boxes on a food bank table. One does not replace the other, and we never claim it
              does.
            </p>
          </div>
        </section>

        <section id="our-why" aria-labelledby="ourWhyHd">
          <div className="wrap">
            <h2 className="hd" id="ourWhyHd">
              Our Why?
            </h2>
            <FoodRow list={["apple", "juice", "banana"]} />
            <p className="our-why-lede">
              Millions of pounds of edible school food go to waste each year while New Yorkers face
              food insecurity. As SNAP cuts threaten food access, Stock The Block bridges this gap
              by redirecting sealed, unopened surplus food to food pantries and community fridges.
            </p>
            <WhyStats />
          </div>
        </section>

        <section
          id="limits"
          style={{ background: "var(--surface)", borderTop: "1px solid var(--line)" }}
        >
          <div className="wrap" style={{ paddingTop: "72px", paddingBottom: "72px" }}>
            <p className="eyebrow" data-reveal="">
              The limits
            </p>
            <h2 className="hd" data-mask="" style={{ marginBottom: "40px", maxWidth: "640px" }}>
              <span className="mask-l">
                <span data-line="">What this does not do,</span>
              </span>{" "}
              <span className="mask-l">
                <span data-line="">in plain words.</span>
              </span>
            </h2>
            <div className="limits-grid">
              {WHY_LIMITS.map((l) => (
                <div data-reveal="" key={l.label}>
                  <p className="lbl">{l.label}</p>
                  <p className="body">{l.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="why-act" aria-labelledby="whyActHd">
          <div className="wrap">
            <h2 id="whyActHd">So we’re writing a law.</h2>
            <p>
              The School Food Recovery Act would require New York City schools to donate good food
              instead of throwing it out.
            </p>
            <SiteLink className="cover-btn" href="/policy">
              See the plan
            </SiteLink>
          </div>
        </section>

        <div className="wrap sources-row">
          <button
            type="button"
            className="sources-trigger"
            id="sourcesOpen"
            aria-haspopup="dialog"
            aria-controls="sources"
          >
            Sources
          </button>
        </div>

        {/* Sources live in a popup rather than a long list at the foot of the
            page. The footnote links, the footer's "Sources" link and
            /why#sources, /why#src-N all open it; a numbered link also
            highlights that entry. */}
        <dialog className="sources-dialog" id="sources" aria-labelledby="sourcesTitle">
          <div className="sd-head">
            <p className="sd-title" id="sourcesTitle">
              Sources
            </p>
            <button type="button" className="sd-close" aria-label="Close sources">
              ×
            </button>
          </div>
          <div className="sd-body">
            <ol className="sources-list">
              {WHY_SOURCES.map((s) => (
                <li id={"src-" + s.n} key={s.n}>
                  {s.n}. {s.text}
                  {s.link && (
                    <>
                      {" "}
                      <a href={s.link.href} target="_blank" rel="noopener">
                        {s.link.label}
                      </a>
                    </>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </dialog>
      </main>

      <Footer current="why" />
      <WhyEffects />
      <SiteEffects all palette />
    </>
  );
}
