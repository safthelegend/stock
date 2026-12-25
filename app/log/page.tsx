import LogApp from "@/components/log/LogApp";
import Footer from "@/components/site/Footer";
import Nav from "@/components/site/Nav";
import PageSetup from "@/components/site/PageSetup";
import SiteEffects from "@/components/site/SiteEffects";
import SiteLink from "@/components/site/SiteLink";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "Delivery log: Stock The Block" },
  alternates: { canonical: "/log" },
  description:
    "The public record of every Stock The Block delivery: the date, the weight and whether it has been checked.",
  openGraph: {
    images: [
      {
        url: "https://stocktheblock.com/og-image.png?v=2",
        width: 1200,
        height: 630,
        alt: "Stock The Block: reducing in-school food waste, one meal at a time. Built by students, for the people.",
      },
    ],
  },
  twitter: { card: "summary_large_image", images: "https://stocktheblock.com/og-image.png?v=2" },
};

export default function LogPage() {
  return (
    <>
      <PageSetup
        sheets={["site", "design", "cardboard"]}
        css="app/log/log.css"
        bodyClass="has-cover"
        bodyAttrs={{ "data-cover": "green" }}
      />
      <a className="skip-link" href="#top">
        Skip to content
      </a>
      <Nav current="log" />
      <main>
        <LogApp
          trackingLink={
            <SiteLink className="cover-btn ghost" href="/tracking">
              How we track a box
            </SiteLink>
          }
        />
      </main>
      <Footer current="log" />
      <SiteEffects progress offline palette />
    </>
  );
}
