import CardboardBox from "@/components/site/CardboardBox";
import Footer from "@/components/site/Footer";
import Nav from "@/components/site/Nav";
import PageSetup from "@/components/site/PageSetup";
import SiteLink from "@/components/site/SiteLink";
import type { Metadata } from "next";

/* The 404 page: the box, lost, where its dashed route runs out. */

export const metadata: Metadata = {
  title: { absolute: "Page not found: Stock The Block" },
};

export default function NotFound() {
  return (
    <>
      <PageSetup
        sheets={["site", "design", "cardboard"]}
        lateCss="app/not-found.css"
        bodyClass="has-cover"
        bodyAttrs={{ "data-cover": "sky" }}
      />
      <a className="skip-link" href="#top">
        Skip to content
      </a>
      <Nav />
      <main id="top" className="cover lost" aria-labelledby="lostHd">
        <div className="wrap cover-grid">
          <div className="cover-copy">
            <h1 className="cover-title" id="lostHd">
              This box took a wrong turn.
            </h1>
            <p className="cover-line">
              The page you’re looking for has moved, or was never here (404).
            </p>
            <div className="cover-actions">
              <SiteLink className="cover-btn" href="/">
                Take me home
              </SiteLink>
              <SiteLink className="cover-btn ghost" href="/fridges">
                Find a fridge
              </SiteLink>
            </div>
          </div>
          <div className="lost-art" aria-hidden="true">
            <svg viewBox="0 0 520 420">
              <path
                className="lost-route"
                d="M-60 372 H96 C170 372 188 300 128 282 C62 262 40 344 118 372 H430"
              />
              <g className="lost-sign">
                <path d="M418 372 V120" />
                <path className="a" d="M396 132 H486 L508 156 L486 180 H396Z" />
                <path className="b" d="M440 196 H350 L328 220 L350 244 H440Z" />
              </g>
              <text x="438" y="164">
                ?
              </text>
              <text x="378" y="228">
                ?
              </text>
            </svg>
            <CardboardBox className="lost-box" tone="green" face="lost" />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
