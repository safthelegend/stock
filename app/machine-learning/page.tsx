import MLScene from "@/components/ml/MLScene";
import Footer from "@/components/site/Footer";
import Nav from "@/components/site/Nav";
import PageSetup from "@/components/site/PageSetup";
import SiteEffects from "@/components/site/SiteEffects";
import type { Metadata } from "next";

/* Machine Learning: Count the Box (was machine-learning.html). */

const OG_IMAGE = "https://stocktheblock.com/og-image.png?v=2";

export const metadata: Metadata = {
  title: { absolute: "Machine Learning: Stock The Block" },
  alternates: { canonical: "/machine-learning" },
  description:
    "Count the Box: a model that counts the food in every Stock The Block delivery from its photo. Coming soon.",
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

export default function MachineLearningPage() {
  return (
    <>
      <PageSetup
        sheets={["site", "scenes", "design"]}
        lateCss="app/machine-learning/machine-learning-late.css"
        htmlAttrs={{ "data-page": "ml" }}
      />
      <a className="skip-link" href="#top">
        Skip to content
      </a>
      <Nav current="machine-learning" />
      <MLScene>
        <div className="ml-copy">
          <p className="ml-kicker">Count the Box</p>
          <h1 className="ml-title">Machine Learning</h1>
          <p className="ml-line">A model that counts the food in every box from its photo.</p>
          <p className="ml-soon">
            <i aria-hidden="true"></i>Coming soon
          </p>
        </div>
      </MLScene>
      <Footer current="machine-learning" peek={false} />
      <SiteEffects />
    </>
  );
}
