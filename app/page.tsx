import ColdChain from "@/components/home/ColdChain";
import Gallery from "@/components/home/Gallery";
import HeroBox from "@/components/home/HeroBox";
import ImpactLive from "@/components/home/ImpactLive";
import NetworkSection from "@/components/home/NetworkSection";
import PartnerStrip from "@/components/home/PartnerStrip";
import ProcessStepper from "@/components/home/ProcessStepper";
import EmblemStrip from "@/components/site/EmblemStrip";
import Footer from "@/components/site/Footer";
import Nav from "@/components/site/Nav";
import { DELIVERING_COUNT } from "@/lib/data/sites";
import PageSetup from "@/components/site/PageSetup";
import SiteEffects from "@/components/site/SiteEffects";
import SiteLink from "@/components/site/SiteLink";
import { HOME_PALETTE, IMPACT_TYPED, PARTNERS } from "@/lib/home/content";
import { METRIC_ICONS } from "@/lib/home/metricIcons";
import type { Metadata } from "next";

/* The home page (was index.html + assets/mainpage.js). */

const OG_IMAGE = "https://stocktheblock.com/og-image.png?v=2";

export const metadata: Metadata = {
  title: { absolute: "Stock The Block" },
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

const fmt = (n: number) => n.toLocaleString("en-US");

function Metric({
  icon,
  live,
  children,
  label,
}: {
  icon: keyof typeof METRIC_ICONS;
  live?: boolean;
  children: React.ReactNode;
  label: string;
}) {
  return (
    <li className={"metric" + (live ? " is-live" : "")}>
      <span
        className="metric-ico"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: METRIC_ICONS[icon] }}
      />
      <p className="metric-num">{children}</p>
      <p className="metric-label">{label}</p>
    </li>
  );
}

const LEARN = [
  {
    kicker: "How we track every box",
    body: "The sealed box, the temperature loggers, and the public delivery log anyone can check.",
    href: "/tracking",
    link: "See the tracking",
  },
  {
    kicker: "Why this matters now",
    body: "SNAP is being cut. What that means for NYC, and what rescued food can and can’t fix.",
    href: "/why",
    link: "Read why",
  },
  {
    kicker: "Meet the team",
    body: "The students behind this, the schools they come from, and what each role does.",
    href: "/team",
    link: "Meet us",
  },
  {
    kicker: "Start it at your school",
    body: "Step-by-step setup and printable paperwork.",
    href: "/getting-started",
    link: "Get started",
  },
];

const JOIN_WAYS = [
  { as: "student", who: "For students", what: "Join a crew." },
  { as: "school", who: "For schools", what: "Start it at your school." },
  { as: "dropoff", who: "For food banks & fridges", what: "Become a drop-off." },
];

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

      {/* #heropin is the pinned scroll that opens the 3D box's lid (HeroBox). */}
      <div id="heropin" className="cover">
        <header id="top" className="wrap hero-grid">
          <div className="hero-text">
            <div className="prelaunch is-live" id="heroStatus">
              <p className="prelaunch-tag cover-kicker">
                Now delivering with {DELIVERING_COUNT} partner schools across NYC &amp; Long Island.
              </p>
            </div>
            <h1
              className="hero-h1"
              style={{ animation: "fadeUp 0.7s cubic-bezier(0.16,1,0.3,1) 100ms both" }}
            >
              Connecting schools’ leftover lunch food to local food banks/community fridges.{" "}
              <em>Every meal tracked.</em>
            </h1>
            <div style={{ animation: "fadeUp 0.6s cubic-bezier(0.16,1,0.3,1) 380ms both" }}>
              <p className="cover-line">
                We pack sealed, unopened food from schools into cold, insulated boxes, walk it to a
                convenient food bank/community fridge, and post the impact.
              </p>
              <div className="cover-actions">
                <SiteLink href="/work-with-us" className="cover-btn">
                  Work with us
                </SiteLink>
                <a href="#how" className="cover-btn ghost">
                  How it works <span aria-hidden="true">↓</span>
                </a>
              </div>
              <p className="hero-need">
                Need food? <SiteLink href="/fridges">Find a fridge near you</SiteLink>
              </p>
            </div>
          </div>
          {/* Live impact counter: the typed numbers are the last known totals
              (IMPACT_TYPED); ImpactLive loads the current ones and keeps them
              in step with the public delivery log. */}
          <section
            className="impact is-waiting"
            id="impact"
            aria-labelledby="impactLabel"
            data-no-anchor=""
            data-at={IMPACT_TYPED.at}
          >
            <p className="impact-live" id="impactLive">
              <span className="live-dot" aria-hidden="true"></span>
              <span id="impactLiveText">Updating live</span>
            </p>
            <p className="impact-fig">
              <span className="impact-num" id="impactLbs">
                {fmt(IMPACT_TYPED.lbs)}
              </span>
              <span className="impact-unit"> lbs</span>
            </p>
            <h2 className="impact-label" id="impactLabel">
              of food waste eliminated
            </h2>
            <p className="impact-meta">
              <span id="impactCount">{IMPACT_TYPED.count}</span>{" "}
              <span id="impactCountWord">verified deliveries</span> · as of{" "}
              <span id="impactDate">{IMPACT_TYPED.dateText}</span>
            </p>
            <SiteLink className="impact-link" href="/log">
              See every delivery <span aria-hidden="true">→</span>
            </SiteLink>
            <p className="vh" id="impactSR" aria-live="polite"></p>
          </section>
          <div
            className="visual"
            style={{ display: "flex", justifyContent: "center", alignItems: "center" }}
          >
            <HeroBox />
          </div>
        </header>
      </div>

      {/* Our Impact. Partner schools and volunteers are typed in here; the
          deliveries and pounds are kept in step with the live log. */}
      <section id="our-impact" className="sec" aria-labelledby="ourImpactHd">
        <div className="wrap">
          <header className="sec-head">
            <h2 className="sec-title" id="ourImpactHd">
              Our Impact
            </h2>
            <p className="sec-lede">
              Every delivery is checked by an admin and posted to our public delivery log.
            </p>
          </header>
          <ul className="metrics" id="metrics">
            <Metric icon="school" label="Partner Schools">
              <span data-count={DELIVERING_COUNT}>{DELIVERING_COUNT}</span>
            </Metric>
            <Metric icon="people" label="Student Volunteers">
              <span data-count="100">100</span>+
            </Metric>
            <Metric icon="box" live label="Successful Deliveries">
              <span id="metricDeliveries" data-count={IMPACT_TYPED.count}>
                {IMPACT_TYPED.count}
              </span>
            </Metric>
            <Metric icon="scale" live label="Lbs of Food Waste Eliminated">
              <span id="metricLbs" data-count="1000">
                1,000
              </span>
              +
            </Metric>
          </ul>
          <p className="metrics-live" id="metricsLive">
            <span className="live-dot" aria-hidden="true"></span>
            <span>
              Deliveries and pounds update live from our{" "}
              <SiteLink href="/log">delivery log</SiteLink>
            </span>
          </p>
          <Gallery />
        </div>
      </section>

      {/* Partners: one card per partner organization (PARTNERS). The logo is a
          one-colour mask, painted in the brand green by design.css. */}
      <section id="partners" className="sec" aria-labelledby="endorseHd">
        <div className="wrap">
          <header className="sec-head">
            <h2 className="sec-title" id="endorseHd">
              Partners &amp; Press
            </h2>
            <p className="sec-lede">Organizations that back our work.</p>
          </header>
          <div className="endorse-grid">
            {PARTNERS.map((p) => (
              <article className="endorse-card" key={p.mark}>
                {p.logoLabel && p.href ? (
                  <a
                    className="endorse-logo"
                    href={p.href}
                    target="_blank"
                    rel="noopener"
                    aria-label={p.logoLabel}
                  >
                    <span className={"endorse-mark endorse-" + p.mark} aria-hidden="true"></span>
                  </a>
                ) : (
                  <div className="endorse-logo">
                    <span className={"endorse-mark endorse-" + p.mark} aria-hidden="true"></span>
                  </div>
                )}
                <div className="endorse-body">
                  <p className="endorse-kicker">{p.kicker}</p>
                  <h3 className="endorse-name">{p.name}</h3>
                  <p className="endorse-text">{p.text}</p>
                  {p.href && p.linkText && (
                    <a
                      className="doc-toggle endorse-link"
                      href={p.href}
                      target="_blank"
                      rel="noopener"
                    >
                      {p.linkText} <span aria-hidden="true">→</span>
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
          <PartnerStrip />
          <p className="sec-more">
            <SiteLink className="doc-toggle" href="/partners" style={{ textDecoration: "none" }}>
              See everyone we work with <span aria-hidden="true">→</span>
            </SiteLink>
          </p>
        </div>
      </section>

      <section id="how" className="sec" aria-labelledby="howHd">
        <div className="wrap">
          <header className="sec-head">
            <h2 className="sec-title" id="howHd">
              Our Process
            </h2>
            <p className="sec-lede">
              Four steps take food from a school to a community fridge the same afternoon.
            </p>
          </header>
          <ProcessStepper />
        </div>
      </section>

      <div className="instrument is-plain">
        <section id="sensors" className="sec" aria-labelledby="safetyHd">
          <div className="wrap">
            <header className="sec-head">
              <h2 className="sec-title" id="safetyHd">
                Food Safety
              </h2>
              <p className="sec-lede">
                Food safety is our top priority. Every box stays at <span data-degf="41"></span> or
                colder, from the school to the fridge. On this sample trip the box got too warm at
                the handoff; press <strong>Add ice pack</strong> to see how we keep it safe.
              </p>
            </header>
            <ColdChain />
            <p className="sec-more">
              <SiteLink className="doc-toggle" href="/tracking" style={{ textDecoration: "none" }}>
                How we track every box <span aria-hidden="true">→</span>
              </SiteLink>
            </p>
          </div>
        </section>
      </div>

      <NetworkSection />

      <section id="schools" className="emblems" aria-labelledby="schoolsHd">
        <div className="wrap">
          <p className="emblems-title" id="schoolsHd">
            Built by students from:
          </p>
        </div>
        <EmblemStrip />
      </section>

      {/* The form lives on /work-with-us. This band keeps the #join anchor
          and sends each kind of visitor to the form with their role picked. */}
      <section id="join" className="sec join-band" aria-labelledby="joinHd">
        <div className="wrap">
          <header className="sec-head">
            <h2 className="sec-title" id="joinHd">
              Work With Us
            </h2>
            <p className="sec-lede">
              Whether you’re a student who wants to join, a school, or a food bank/community fridge,
              tell us who you are and we’ll get back to you with next steps.
            </p>
          </header>
          <ul className="jb-ways">
            {JOIN_WAYS.map((w) => (
              <li key={w.as}>
                <SiteLink href={"/work-with-us?as=" + w.as + "#join"}>
                  <span className="jb-for">{w.who}</span>
                  <span className="jb-what">{w.what}</span>
                  <span className="jb-go" aria-hidden="true">
                    →
                  </span>
                </SiteLink>
              </li>
            ))}
          </ul>
          <p className="jb-foot">
            Rather email? <a href="mailto:contact@stocktheblock.com">contact@stocktheblock.com</a>
          </p>
        </div>
      </section>

      <section id="learn" className="sec" aria-labelledby="learnHd">
        <div className="wrap">
          <header className="sec-head">
            <h2 className="sec-title" id="learnHd">
              Learn More
            </h2>
            <p className="sec-lede">
              How we track every box, why this matters now, who we are, and how to start at your
              school.
            </p>
          </header>
          <div className="cards-grid learn-grid">
            {LEARN.map((c) => (
              <div className="card" data-reveal="" key={c.href}>
                <p className="kicker">{c.kicker}</p>
                <p className="body">{c.body}</p>
                <SiteLink className="doc-toggle" href={c.href}>
                  {c.link} <span aria-hidden="true">→</span>
                </SiteLink>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
      <ImpactLive />
      <SiteEffects all palette extra={HOME_PALETTE} />
    </>
  );
}
