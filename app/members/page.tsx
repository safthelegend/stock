import Portal from "@/components/portal/Portal";
import Footer from "@/components/site/Footer";
import Nav from "@/components/site/Nav";
import PageSetup from "@/components/site/PageSetup";
import SiteEffects from "@/components/site/SiteEffects";
import type { Metadata } from "next";

/* The member portal (was members.html). Everything after the bar is
   client-side: sign-in, the delivery form, My deliveries and admins'
   Review (components/portal). Members-only: kept out of search results. */

export const metadata: Metadata = {
  title: { absolute: "Member portal: Stock The Block" },
  robots: { index: false, follow: false },
};

export default function MembersPage() {
  return (
    <>
      <PageSetup sheets={["leaflet", "site", "design", "map", "portal"]} bodyClass="portal" />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Nav variant="portal" />
      <Portal />
      <Footer variant="portal" />
      <SiteEffects />
    </>
  );
}
