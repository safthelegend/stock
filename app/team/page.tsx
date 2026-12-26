import CardboardBox from "@/components/site/CardboardBox";
import EmblemStrip from "@/components/site/EmblemStrip";
import Footer from "@/components/site/Footer";
import Nav from "@/components/site/Nav";
import PageSetup from "@/components/site/PageSetup";
import SiteEffects from "@/components/site/SiteEffects";
import TeamCrews from "@/components/team/TeamCrews";
import { numberWord } from "@/lib/data/sites";
import { CREWS, PEOPLE, peopleLabel } from "@/lib/data/team";
import type { Metadata } from "next";
import type { CSSProperties } from "react";

const OG_ALT =
  "Stock The Block: reducing in-school food waste, one meal at a time. Built by students, for the people.";
const OG = "https://stocktheblock.com/og-image.png?v=2";

export const metadata: Metadata = {
  title: { absolute: "Our Team: Stock The Block" },
  alternates: { canonical: "/team" },
  description:
    "Our team: the students behind Stock The Block, their roles, and the schools they come from. Built by students, for the public.",
  openGraph: { images: [{ url: OG, width: 1200, height: 630, alt: OG_ALT }] },
  twitter: { card: "summary_large_image", images: OG },
};

export default function TeamPage() {
  // The headline and every count are counted from the data, so none can go stale.
  // Mentors are counted on their own, and so are their colleges.
  const mentors = CREWS.find((c) => c.key === "mentor")?.people ?? [];
  const students = PEOPLE.filter((p) => !mentors.includes(p));
  const n = students.length,
    k = new Set(students.map((p) => p.school)).size;
  return (
    <>
      <PageSetup
        sheets={["site", "design", "cardboard"]}
        css="app/team/team.css"
        bodyClass="has-cover"
        bodyAttrs={{ "data-cover": "cream" }}
      />
      <a className="skip-link" href="#top">
        Skip to content
      </a>
      <Nav current="team" />

      <main>
        <header id="top" className="cover team-cover" aria-labelledby="teamHd">
          <div className="wrap">
            <h1 className="cover-title" id="teamHd">
              <span className="t-row">
                <span data-hd="people">{n + (n === 1 ? " student." : " students.")}</span>{" "}
                <span data-hd="schools">{k + (k === 1 ? " school." : " schools.")}</span>
              </span>{" "}
              <span className="t-row t-accent">One box.</span>
            </h1>
            <p className="cover-line">
              Built by students, for the public, with {numberWord(mentors.length)}{" "}
              {mentors.length === 1 ? "mentor" : "mentors"} from{" "}
              {mentors
                .map((m) => m.school)
                .join(", ")
                .replace(/, ([^,]*)$/, " and $1")}
              .
            </p>
            <nav className="shelf" aria-label="Jump to a crew">
              <ul>
                {CREWS.map((c, i) => (
                  <li key={c.key} style={{ "--i": i } as CSSProperties}>
                    <a
                      className="crew-pick"
                      href={"#" + c.anchor}
                      data-crew-link={c.key}
                      aria-label={c.title + ": " + peopleLabel(c.people.length)}
                    >
                      <CardboardBox
                        className="pick-box"
                        tone={c.box.tone}
                        acc={c.box.acc}
                        flag={c.box.flag}
                      />
                      <span className="tape">
                        <span className="tape-name">{c.title}</span>
                        <b className="tape-n" data-crew-n={c.key}>
                          {c.people.length}
                        </b>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </header>

        <section id="crews" className="team-page" aria-label="The team, crew by crew">
          <TeamCrews />
        </section>

        <section id="schools" className="emblems team-emblems" aria-labelledby="schoolsHd">
          <div className="wrap">
            <p className="emblems-title" id="schoolsHd">
              Built by students from:
            </p>
          </div>
          <EmblemStrip />
        </section>
      </main>

      <Footer current="team" />
      <SiteEffects all palette />
    </>
  );
}
