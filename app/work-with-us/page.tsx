import FoodRow from "@/components/site/FoodRow";
import CardboardBox from "@/components/site/CardboardBox";
import Footer from "@/components/site/Footer";
import Nav from "@/components/site/Nav";
import PageSetup from "@/components/site/PageSetup";
import SiteEffects from "@/components/site/SiteEffects";
import SiteLink from "@/components/site/SiteLink";
import JoinForm from "@/components/work-with-us/JoinForm";
import WorkWithUsEffects from "@/components/work-with-us/WorkWithUsEffects";
import type { Metadata } from "next";

const OG_IMAGE = "https://stocktheblock.com/og-image.png?v=2";

export const metadata: Metadata = {
  title: { absolute: "Work With Us: Stock The Block" },
  alternates: { canonical: "/work-with-us" },
  description:
    "Work with Stock The Block: join a student crew, start it at your school, or become a drop-off for a food bank or community fridge.",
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

export default function WorkWithUsPage() {
  return (
    <>
      <PageSetup
        sheets={["site", "design", "cardboard"]}
        css="app/work-with-us/work-with-us.css"
        bodyClass="has-cover"
        bodyAttrs={{ "data-cover": "orange" }}
      />
      <a className="skip-link" href="#top">
        Skip to content
      </a>
      <Nav current="work-with-us" />

      <main>
        <header id="top" className="cover wwu-cover" aria-labelledby="wwuHd" data-no-anchor="">
          <div className="wrap">
            <div className="cover-grid">
              <div className="cover-copy">
                <h1 className="cover-title" id="wwuHd">
                  <span>Welcome to</span> <span>the block.</span>
                </h1>
                <p className="cover-line">
                  Students, schools and food banks/community fridges each start in a different
                  place. Pick yours and we’ll send the right next step.
                </p>
              </div>
              <div className="cover-art">
                <CardboardBox
                  as="div"
                  id="heroBox"
                  tone="green"
                  boxClassName="bx-main"
                  items="apple milk banana"
                  label="The Stock The Block mascot: a cardboard box with its lid open and an apple, a carton of milk and a banana popping out"
                />
              </div>
            </div>
            <ul className="paths">
              <li className="path">
                <div className="path-name">
                  <p className="path-for">For students</p>
                  <h2 className="path-title">Join a crew.</h2>
                </div>
                <p className="path-text">
                  Two or three students on the same slot every week. Go around collecting sealed
                  food, pack it cold, walk it to a fridge.
                </p>
                <a className="path-go stretch" href="#join" data-role="Student, I want to join">
                  Sign up to volunteer
                </a>
              </li>
              <li className="path">
                <div className="path-name">
                  <p className="path-for">For schools</p>
                  <h2 className="path-title">
                    <a className="stretch" href="#join" data-role="School administrator">
                      Start it at your school.
                    </a>
                  </h2>
                </div>
                <p className="path-text">No share table needed. We’ll help with the rest.</p>
                <SiteLink className="path-go" href="/getting-started">
                  See the starter kit
                </SiteLink>
              </li>
              <li className="path">
                <div className="path-name">
                  <p className="path-for">For food banks &amp; fridges</p>
                  <h2 className="path-title">
                    Become a <span className="nw">drop-off.</span>
                  </h2>
                </div>
                <p className="path-text">
                  Take sealed, unopened, cold food from a school nearby, the same afternoon it’s
                  packed and weighed.
                </p>
                <a
                  className="path-go stretch"
                  href="#join"
                  data-role="Partner organization / food bank / community fridge"
                >
                  Talk to us
                </a>
              </li>
            </ul>
          </div>
        </header>

        <section id="join" className="join-sec" aria-labelledby="joinHd" tabIndex={-1}>
          <div className="wrap">
            <header className="join-head">
              <h2 className="join-title" id="joinHd">
                Tell us who you are.
              </h2>
              <FoodRow list={["apple", "banana", "milk"]} />
              <p className="sec-lede">
                Whether you’re a student who wants to join, a school, or a food bank/community
                fridge, tell us who you are and we’ll get back to you with next steps.
              </p>
            </header>
            <div className="paper join-paper">
              <div className="paper-to">
                <p>
                  <small>To</small>Stock The Block
                </p>
                <p>
                  <small>From</small>You
                </p>
              </div>
              <JoinForm
                privacyLink={<SiteLink href="/privacy#collect-contact">Privacy Policy</SiteLink>}
              />
            </div>
          </div>
        </section>
      </main>

      <Footer current="work-with-us" />
      <WorkWithUsEffects />
      <SiteEffects
        progress
        anchors
        offline
        palette
        extra={[
          {
            kind: "section",
            label: "The form",
            href: "#join",
            keywords: "contact signup form email",
          },
        ]}
      />
    </>
  );
}
