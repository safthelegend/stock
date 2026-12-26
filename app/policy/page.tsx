import FoodRow from "@/components/site/FoodRow";
import FoodSticker, { type Food } from "@/components/site/FoodSticker";
import Footer from "@/components/site/Footer";
import Nav from "@/components/site/Nav";
import PageSetup from "@/components/site/PageSetup";
import SiteEffects from "@/components/site/SiteEffects";
import { WallBox, WallBoxDefs } from "@/components/site/WallBox";
import SiteLink from "@/components/site/SiteLink";
import ActBox from "@/components/policy/ActBox";
import {
  CANT_GO,
  CAN_GO,
  ENFORCE,
  GAP,
  GAP_SOURCE,
  LESSONS,
  STAGES,
  STATE_BILL,
  TENETS,
} from "@/lib/data/policy";
import { CONTACT_EMAIL } from "@/lib/data/workWithUs";
import type { Metadata } from "next";
import type { CSSProperties } from "react";

const OG_IMAGE = "https://stocktheblock.com/og-image.png?v=3";

export const metadata: Metadata = {
  title: { absolute: "School Food Recovery Act: Stock The Block" },
  alternates: { canonical: "/policy" },
  description:
    "The School Food Recovery Act: a New York City law students are writing so good school food gets donated, not thrown out. In progress.",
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

const RAIN: { food: Food; x: number; y: number; r: number }[] = [
  { food: "apple", x: 9, y: 22, r: -8 },
  { food: "milk", x: 91, y: 20, r: 9 },
  { food: "orange", x: 6, y: 72, r: 6 },
  { food: "carrot", x: 95, y: 66, r: -8 },
  { food: "juice", x: 24, y: 97, r: -6 },
  { food: "banana", x: 78, y: 96, r: 5 },
];

const pct = (n: number) => Math.round((n / GAP.buildings) * 100);
const fmt = (n: number) => n.toLocaleString("en-US");

export default function PolicyPage() {
  return (
    <>
      <PageSetup
        sheets={["site", "design", "cardboard"]}
        lateCss="app/policy/policy.css"
        bodyClass="has-cover policy"
        bodyAttrs={{ "data-cover": "policy" }}
      />
      <a className="skip-link" href="#top">
        Skip to content
      </a>
      <Nav current="policy" />

      <main>
        <header id="top" className="cover po-cover" aria-labelledby="poHd" data-no-anchor="">
          <div className="wrap cover-grid">
            <div className="cover-copy">
              <p className="po-status">
                <i aria-hidden="true"></i>In progress
              </p>
              <h1 className="cover-title" id="poHd">
                School Food Recovery Act
              </h1>
              <p className="cover-line">
                We’re students writing a New York City law that would require every school to donate
                its good leftover food instead of throwing it out.
              </p>
            </div>
            <div className="po-art">
              <span className="po-disc" />
              <ActBox />
              {RAIN.map((s) => (
                <span
                  key={s.food}
                  className="po-drop"
                  style={
                    {
                      left: s.x + "%",
                      top: s.y + "%",
                      rotate: s.r + "deg",
                    } as CSSProperties
                  }
                >
                  <FoodSticker food={s.food} falling={s.y < 40} />
                </span>
              ))}
            </div>
          </div>
        </header>

        <section className="po-sec" aria-labelledby="gapHd">
          <div className="wrap po-gap">
            <div>
              <h2 id="gapHd">The tables are there. The food still gets tossed.</h2>
              <p>
                {fmt(GAP.tables)} of the {fmt(GAP.buildings)} buildings serving school food in New
                York City have a share table. Only {GAP.donating} donated any of it to an outside
                group.
              </p>
              <p>
                State law lets schools donate. It doesn’t make them.{" "}
                <a href={STATE_BILL} target="_blank" rel="noopener">
                  A state bill
                </a>{" "}
                would change that, but the city doesn’t have to wait.
              </p>
              <p className="po-src">
                Source:{" "}
                <a href={GAP_SOURCE} target="_blank" rel="noopener">
                  NYC Comptroller, FY25
                </a>
              </p>
            </div>
            <figure>
              <div
                className="po-hundred"
                role="img"
                aria-label={`Out of every 100 school buildings, ${pct(GAP.tables)} have a share table and ${pct(GAP.donating)} donate.`}
              >
                <WallBoxDefs />
                {Array.from({ length: 100 }, (_, i) => {
                  const [tint, ink] =
                    i < pct(GAP.donating)
                      ? ["#e0555b", "#1b2247"]
                      : i < pct(GAP.tables)
                        ? ["#c9d3f0", "#1b2247"]
                        : ["transparent", "#a9adbf"];
                  return <WallBox key={i} tint={tint} ink={ink} />;
                })}
              </div>
              <figcaption>
                <b>Out of every 100 school buildings</b>
                <span className="is-give">{pct(GAP.donating)} donate food</span>
                <span className="is-table">{pct(GAP.tables)} have a share table</span>
              </figcaption>
            </figure>
          </div>
        </section>

        <section className="po-sec po-tenets" aria-labelledby="tenetsHd">
          <div className="wrap">
            <div className="po-hd">
              <h2 id="tenetsHd">What the law would do</h2>
              <span className="po-stamp" aria-hidden="true">
                Required
              </span>
            </div>
            <ul>
              {TENETS.map((t) => (
                <li key={t.title}>
                  <FoodSticker food={t.food} />
                  <div>
                    <h3>{t.title}</h3>
                    <p>{t.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="po-sec po-rule" aria-labelledby="ruleHd">
          <div className="wrap">
            <h2 id="ruleHd">Throwing it out stops being an option.</h2>
            <ol>
              {ENFORCE.map((e, i) => (
                <li key={e.title}>
                  <span aria-hidden="true">{i + 1}</span>
                  <h3>{e.title}</h3>
                  <p>{e.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="po-sec" id="curriculum" aria-labelledby="currHd">
          <div className="wrap">
            <h2 id="currHd">The share table curriculum</h2>
            <FoodRow list={["apple", "milk", "carrot"]} />
            <p className="po-lede">
              A law can put a table in every cafeteria. Students still have to use it. So we’re
              building a short set of lessons any school could teach, with versions for each grade
              level.
            </p>
            <div className="po-curr">
              <ol>
                {LESSONS.map((l) => (
                  <li key={l.title}>
                    <h3>{l.title}</h3>
                    <p>{l.body}</p>
                  </li>
                ))}
              </ol>
              <div className="po-board" aria-label="From lesson two: what can go on the table">
                <p className="po-board-hd">Can it go on the table?</p>
                <div className="po-board-foods" aria-hidden="true">
                  <FoodSticker food="juice" />
                  <FoodSticker food="apple" />
                  <FoodSticker food="milk" />
                  <FoodSticker food="banana" />
                </div>
                <h4>Yes</h4>
                <ul className="is-yes">
                  {CAN_GO.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
                <h4>No</h4>
                <ul className="is-no">
                  {CANT_GO.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="po-sec po-where" aria-labelledby="whereHd">
          <div className="wrap">
            <h2 id="whereHd">Where it stands</h2>
            <ol>
              {STAGES.map((s, i) => (
                <li key={s} aria-current={i === 0 ? "step" : undefined}>
                  <span>{s}</span>
                  {i === 0 && <b>We’re here</b>}
                </li>
              ))}
            </ol>
            <div className="po-help">
              <p>Want this at your school, or want to help write it?</p>
              <div className="cover-actions">
                <SiteLink className="cover-btn" href="/work-with-us#join">
                  Join us
                </SiteLink>
                <a
                  className="cover-btn ghost"
                  href={"mailto:" + CONTACT_EMAIL + "?subject=School%20Food%20Recovery%20Act"}
                >
                  Email the policy team
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer current="policy" />
      <SiteEffects progress offline palette />
    </>
  );
}
