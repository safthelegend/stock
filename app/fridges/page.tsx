import FoodRow from "@/components/site/FoodRow";
import FridgeFinder, { type NearbyStations } from "@/components/fridges/FridgeFinder";
import CardboardBox from "@/components/site/CardboardBox";
import Footer from "@/components/site/Footer";
import Nav from "@/components/site/Nav";
import PageSetup from "@/components/site/PageSetup";
import SiteEffects from "@/components/site/SiteEffects";
import SiteLink from "@/components/site/SiteLink";
import { TRK_FRIDGE_SVG } from "@/lib/data/trackingArt";
import stations from "@/lib/data/transit/stations.json";
import type { Metadata } from "next";

const OG = "https://stocktheblock.com/og-image.png?v=2";

export const metadata: Metadata = {
  title: { absolute: "Find a fridge: Stock The Block" },
  alternates: { canonical: "/fridges" },
  description:
    "Free food near you: the New York City community fridges Stock The Block students stock, when each one was last filled, and how to get there.",
  openGraph: {
    title: "Find a community fridge near you",
    images: [
      {
        url: OG,
        width: 1200,
        height: 630,
        alt: "Stock The Block: reducing in-school food waste, one meal at a time. Built by students, for the people.",
      },
    ],
  },
  twitter: { card: "summary_large_image", images: OG },
};

export default function FridgesPage() {
  return (
    <>
      <PageSetup
        sheets={["leaflet", "site", "design", "map", "cardboard"]}
        lateCss="app/fridges/fridges.css"
        bodyClass="has-cover"
        bodyAttrs={{ "data-cover": "mint" }}
      />
      <a className="skip-link" href="#fridges">
        Skip to the fridges
      </a>
      <Nav current="fridges" />

      <header id="top" className="cover fr-cover" aria-labelledby="frTitle" data-no-anchor="">
        <div className="wrap cover-grid">
          <div className="cover-copy">
            <p className="cover-kicker">Free food</p>
            <h1 className="cover-title" id="frTitle">
              <span>Find a fridge</span> <span>near you.</span>
            </h1>
            <p className="cover-line">
              Community fridges are free for anyone. No sign-up, no ID. These are the ones our
              students stock, and when we last filled each one.
            </p>
            <div className="cover-actions">
              <a className="cover-btn" href="#fridges">
                See the fridges
              </a>
            </div>
          </div>
          <div className="cover-art fr-art" aria-hidden="true">
            <span className="fr-fridge" dangerouslySetInnerHTML={{ __html: TRK_FRIDGE_SVG }} />
            <CardboardBox className="fr-box" tone="green" open items="apple milk banana" />
          </div>
        </div>
      </header>

      <main>
        <FridgeFinder stations={stations as NearbyStations} />
        <section className="wrap fr-about" aria-labelledby="frAboutHd">
          <h2 className="sec-title" id="frAboutHd">
            Before you go
          </h2>
          <FoodRow list={["apple", "carrot", "milk"]} />
          <ul>
            <li>
              <b>The dates only cover our deliveries.</b> Neighbors and other groups fill these
              fridges too, and food can go quickly, so what’s inside changes through the day.
            </li>
            <li>
              <b>Need more than a fridge?</b> New York City’s{" "}
              <a href="https://finder.nyc.gov/foodhelp/" rel="noopener">
                FoodHelp map
              </a>{" "}
              lists food pantries and free meals, or call 311.
            </li>
            <li>
              <b>Run a fridge or a pantry?</b>{" "}
              <SiteLink href="/work-with-us">Ask us about deliveries</SiteLink>. Every one we make
              is on the <SiteLink href="/log">public delivery log</SiteLink>.
            </li>
          </ul>
        </section>
      </main>

      <Footer current="fridges" />
      <SiteEffects progress offline palette />
    </>
  );
}
