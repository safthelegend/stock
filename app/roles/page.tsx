import Footer from "@/components/site/Footer";
import Nav from "@/components/site/Nav";
import PageSetup from "@/components/site/PageSetup";
import SiteEffects from "@/components/site/SiteEffects";
import SiteLink from "@/components/site/SiteLink";
import { ROLES } from "@/lib/data/roles";
import type { Metadata } from "next";

const OG_ALT =
  "Stock The Block: reducing in-school food waste, one meal at a time. Built by students, for the people.";
const OG = "https://stocktheblock.com/og-image.png?v=3";

export const metadata: Metadata = {
  title: { absolute: "Team Roles: Stock The Block" },
  alternates: { canonical: "/roles" },
  description:
    "What each role on the Stock The Block team does, from the founder to the collection coordinator.",
  openGraph: { images: [{ url: OG, width: 1200, height: 630, alt: OG_ALT }] },
  twitter: { card: "summary_large_image", images: OG },
};

export default function RolesPage() {
  return (
    <>
      <PageSetup
        sheets={["site", "design", "cardboard"]}
        lateCss="app/roles/roles.css"
        bodyClass="has-cover"
        bodyAttrs={{ "data-cover": "cream" }}
      />
      <a className="skip-link" href="#top">
        Skip to content
      </a>
      <Nav current="roles" />

      <main>
        <header id="top" className="cover roles-cover" aria-labelledby="rolesHd">
          <div className="wrap">
            <h1 className="cover-title" id="rolesHd">
              Many hands, one box.
            </h1>
            <p className="cover-line">What each role on the team is responsible for.</p>
            <div className="cover-actions">
              <SiteLink className="cover-btn" href="/team">
                Meet the team
              </SiteLink>
            </div>
          </div>
        </header>
        <ul className="wrap roles-list">
          {ROLES.map((r) => (
            <li className="role" key={r.name}>
              <h2 className="role-name">{r.name}</h2>
              <p className="role-desc">{r.description}</p>
            </li>
          ))}
        </ul>
      </main>

      <Footer current="roles" />
      <SiteEffects />
    </>
  );
}
