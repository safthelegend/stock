import LiveTracker from "@/components/home/LiveTracker";
import LatestDelivery from "@/components/home/LatestDelivery";
import NetworkSection from "@/components/home/NetworkSection";
import ProcessStepper from "@/components/home/ProcessStepper";
import FoodRow from "@/components/site/FoodRow";
import FoodSticker, { type Food } from "@/components/site/FoodSticker";
import Footer from "@/components/site/Footer";
import Nav from "@/components/site/Nav";
import PageSetup from "@/components/site/PageSetup";
import SiteEffects from "@/components/site/SiteEffects";
import SiteLink from "@/components/site/SiteLink";
import { PARTNER_ORGS, PRESS } from "@/lib/data/partners";
import { HOME_PALETTE } from "@/lib/home/content";
import type { Metadata } from "next";

/* The home page: hero, latest delivery, how it works, map, partners and
   press, work with us. */

const OG_IMAGE = "https://stocktheblock.com/og-image.png?v=2";

export const metadata: Metadata = {
  title: { absolute: "Stock The Block: NYC school food rescue" },
  alternates: { canonical: "/" },
  description:
    "A student-run program moving sealed surplus cafeteria food from NYC schools to nearby food banks/community fridges, with every delivery on a public log.",
  openGraph: {
    title: "Stock The Block",
    siteName: "Stock The Block",
    description:
      "A student-run program moving sealed surplus cafeteria food from NYC schools to nearby food banks/community fridges.",
    type: "website",
    url: "https://stocktheblock.com/",
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Stock The Block: reducing in-school food waste, one meal at a time. Built by students, for the people.",
      },
    ],
  },
  twitter: { card: "summary_large_image", title: "Stock The Block", images: OG_IMAGE },
};

const JOIN_WAYS: { as: string; food: Food; who: string; what: string }[] = [
  { as: "student", food: "apple", who: "For students", what: "Join a crew." },
  { as: "school", food: "milk", who: "For schools", what: "Start it at your school." },
  { as: "dropoff", food: "orange", who: "For food banks & fridges", what: "Become a drop-off." },
];

/* The logo row: every partner with somewhere to link to. */
const PARTNER_LOGOS = PARTNER_ORGS.filter((p) => p.kicker === "Partner" && p.logoHref);
const NEWS12 = PRESS.find((p) => p.mark === "endorse-news12");

export default function Home() {
  return (
    <>
      <PageSetup
        sheets={["leaflet", "site", "mainpage", "scenes", "design", "cardboard"]}
        lateCss="app/home-late.css"
        bodyClass="has-cover home"
        bodyAttrs={{ "data-cover": "green" }}
      />
      <a className="skip-link" href="#top">
        Skip to content
      </a>
      <Nav current="home" />

      <main>
        <header id="top" className="hero" data-no-anchor="">
          <div className="wrap hero-grid">
            <div className="hero-art">
              <LiveTracker />
            </div>
            <div>
              <h1 className="hero-h1">
                Connecting schools’ leftover lunch food to local food banks/community fridges.{" "}
                <em>Every meal tracked.</em>
              </h1>
              <p className="hero-where">Run by students across NYC, California, and Long Island.</p>
              <div className="cover-actions">
                <SiteLink href="/work-with-us" className="cover-btn">
                  Work with us
                </SiteLink>
                <SiteLink href="/fridges" className="cover-btn ghost">
                  Find a fridge
                </SiteLink>
              </div>
            </div>
          </div>
        </header>

        <section id="latest" className="sec" aria-labelledby="latestHd">
          <div className="wrap">
            <header className="sec-head">
              <h2 className="sec-title" id="latestHd">
                Latest delivery
              </h2>
              <FoodRow list={["apple", "milk", "carrot"]} />
            </header>
            <LatestDelivery />
          </div>
        </section>

        <section id="how" className="sec" aria-labelledby="howHd">
          <div className="wrap">
            <header className="sec-head">
              <h2 className="sec-title" id="howHd">
                How it works
              </h2>
              <p className="sec-lede">
                Four steps take food from a school to a community fridge the same afternoon.
              </p>
              <FoodRow list={["orange", "juice", "banana"]} />
            </header>
            <ProcessStepper />
          </div>
        </section>

        <NetworkSection />

        {/* Partners and press come from lib/data/partners.ts, like /partners. */}
        <section id="partners" className="sec" aria-labelledby="partnersHd">
          <div className="wrap">
            <header className="sec-head">
              <h2 className="sec-title" id="partnersHd">
                Partners &amp; Press
              </h2>
              <FoodRow list={["milk", "orange", "apple"]} />
            </header>
            <ul className="logo-row">
              {PARTNER_LOGOS.map((p) => (
                <li key={p.name}>
                  <a href={p.logoHref} target="_blank" rel="noopener" aria-label={p.logoLabel}>
                    <span className={"endorse-mark " + p.mark} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
            {NEWS12 && (
              <article className="press-story paper">
                <span className={"endorse-mark " + NEWS12.mark} aria-hidden="true" />
                <div>
                  <h3>{NEWS12.name}</h3>
                  <p>{NEWS12.text}</p>
                  {NEWS12.link && (
                    <a className="text-link" href={NEWS12.link.href} target="_blank" rel="noopener">
                      {NEWS12.link.text}
                    </a>
                  )}
                </div>
              </article>
            )}
          </div>
        </section>

        {/* The form lives on /work-with-us. This band keeps the #join anchor
            and sends each kind of visitor to the form with their role picked. */}
        <section id="join" className="sec" aria-labelledby="joinHd">
          <div className="wrap">
            <header className="sec-head">
              <h2 className="sec-title" id="joinHd">
                Work With Us
              </h2>
              <p className="sec-lede">
                Whether you’re a student who wants to join, a school, or a food bank/community
                fridge, tell us who you are and we’ll get back to you with next steps.
              </p>
              <FoodRow list={["carrot", "banana", "juice"]} />
            </header>
            <ul className="join-cards">
              {JOIN_WAYS.map((w) => (
                <li key={w.as}>
                  <SiteLink className="ticket" href={"/work-with-us?as=" + w.as + "#join"}>
                    <FoodSticker food={w.food} />
                    <span className="jc-tear" aria-hidden="true" />
                    <span className="jc-who">{w.who}</span>
                    <span className="jc-what">{w.what}</span>
                  </SiteLink>
                </li>
              ))}
            </ul>
            <p className="join-email">
              Rather email? <a href="mailto:contact@stocktheblock.com">contact@stocktheblock.com</a>
            </p>
          </div>
        </section>
      </main>

      <Footer />
      <SiteEffects progress anchors offline palette extra={HOME_PALETTE} />
    </>
  );
}
