import Footer from "@/components/site/Footer";
import Nav from "@/components/site/Nav";
import PageSetup from "@/components/site/PageSetup";
import SiteEffects from "@/components/site/SiteEffects";
import SiteLink from "@/components/site/SiteLink";
import { ROLES } from "@/lib/data/roles";
import type { Metadata } from "next";

const OG_ALT =
  "Stock The Block: reducing in-school food waste, one meal at a time. Built by students, for the people.";
const OG = "https://stocktheblock.com/og-image.png?v=2";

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
      <PageSetup sheets={["site"]} css="app/roles/roles.css" />
      <a className="skip-link" href="#top">
        Skip to content
      </a>
      <Nav current="roles" />

      <main>
        <header id="top" className="wrap roles-head">
          <SiteLink className="roles-back" href="/team">
            ← Back to the team
          </SiteLink>
          <h1>Team Roles</h1>
          <p className="body-p">What each role on the team is responsible for.</p>
        </header>
        <ul className="roles-list">
          {ROLES.map((r) => (
            <li className="role" key={r.name}>
              <h2 className="role-name">{r.name}</h2>
              <p className="role-desc">{r.description}</p>
            </li>
          ))}
        </ul>
      </main>

      <Footer current="roles" peek={false} />
      <SiteEffects />
    </>
  );
}
