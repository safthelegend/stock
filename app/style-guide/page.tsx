/* The proof page for the shared foundation: every shared component, rendered
   the way a ported page uses it. Not linked from anywhere; noindex. */
import type { Metadata } from "next";
import PageSetup from "@/components/site/PageSetup";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import SiteEffects from "@/components/site/SiteEffects";
import Mascot from "@/components/site/Mascot";
import CardboardBox from "@/components/site/CardboardBox";
import BoxFace from "@/components/site/BoxFace";
import ProcessScene from "@/components/site/ProcessScene";
import Icon from "@/components/site/Icon";
import EmblemStrip from "@/components/site/EmblemStrip";
import TempChart from "@/components/site/TempChart";
import { ICONS, type IconName } from "@/lib/stb/icons";
import { SCENE_KEYS } from "@/lib/stb/scenes";
import type { MascotState } from "@/lib/stb/mascot";
import StyleGuideDemo from "@/components/style-guide/StyleGuideDemo";

export const metadata: Metadata = {
  title: { absolute: "Style guide: Stock The Block" },
  robots: { index: false, follow: false },
};

const STATES: MascotState[] = ["idle", "warm", "record", "confirmed", "empty", "collect", "pack", "deliver"];
const T0 = Date.UTC(2026, 10, 3, 18, 40);
const READINGS = Array.from({ length: 40 }, (_, i) => ({ t: T0 + i * 90_000, c: 3 + Math.sin(i / 5) * 1.6 + (i === 27 ? 3.4 : 0) }));

export default function StyleGuide() {
  return (
    <>
      <PageSetup sheets={["site", "scenes", "design", "cardboard"]} css="app/style-guide/style-guide.css"
        bodyClass="has-cover" bodyAttrs={{ "data-cover": "kraft" }} />
      <a className="skip-link" href="#top">Skip to content</a>
      <Nav />
      <main id="top" className="wrap sg-main">
        <section>
          <p className="eyebrow" data-reveal>Foundation</p>
          <h1>Style guide</h1>
          <p className="body-p" data-reveal>Every shared component, as the ported pages use them. Food stays at <span data-degf="41"></span> or colder; a box holds about <span data-lbs="12"></span>.</p>
        </section>

        <section>
          <h2>Mascot</h2>
          <div className="sg-row">
            {STATES.map((s) => (
              <div className="sg-cell" key={s}><Mascot state={s} blink className="sg-mascot" />{s}</div>
            ))}
            <div className="sg-cell"><Mascot state="idle" glasses breathe className="sg-mascot" />glasses</div>
            <div className="sg-cell"><Mascot state="inrange" solid className="sg-mascot" />solid</div>
          </div>
        </section>

        <section>
          <h2>Cardboard box</h2>
          <div className="sg-row">
            <div className="sg-cell"><CardboardBox className="sg-box" />kraft</div>
            <div className="sg-cell"><CardboardBox className="sg-box" tone="green" acc="bowtie" />green, bowtie</div>
            <div className="sg-cell"><CardboardBox className="sg-box" acc="tophat" />tophat</div>
            <div className="sg-cell"><CardboardBox className="sg-box" acc="flag" flag="#E8871E" />flag</div>
            <div className="sg-cell"><CardboardBox className="sg-box" tone="green" acc="hardhat" />hardhat</div>
            <div className="sg-cell"><CardboardBox className="sg-box" acc="beanie" />beanie</div>
            <div className="sg-cell"><CardboardBox className="sg-box" tone="green" acc="glasses" face="wow" />glasses, wow</div>
            <div className="sg-cell"><CardboardBox className="sg-box" tone="green" open items="apple milk banana" />open, items</div>
            <div className="sg-cell"><CardboardBox className="sg-box" face="lost" label="A worried box" />lost</div>
            <div className="sg-cell"><BoxFace className="sg-ava" tint="#ECF3E1" ink="#3B592A" />avatar</div>
            <div className="sg-cell"><BoxFace className="sg-ava" tint="#D5E8F3" ink="#1C3B52" />avatar</div>
            <div className="sg-cell"><CardboardBox className="sg-ava" faceOnly tone="green" />faceOnly</div>
          </div>
          <StyleGuideDemo />
        </section>

        <section>
          <h2>Process scenes</h2>
          <div className="sg-scenes">
            {SCENE_KEYS.map((k) => <ProcessScene key={k} name={k} />)}
          </div>
          <h3>Polished (tracking page)</h3>
          <div className="sg-scenes">
            {SCENE_KEYS.map((k) => <ProcessScene key={k} name={k} polished lid className="postcard" />)}
          </div>
        </section>

        <section>
          <h2>Icons</h2>
          <div className="sg-icons">
            {(Object.keys(ICONS) as IconName[]).map((n) => <span key={n} title={n}><Icon name={n} size={24} /></span>)}
          </div>
        </section>

        <section>
          <h2>Emblem strip</h2>
          <EmblemStrip />
        </section>

        <section>
          <h2>Temperature chart</h2>
          <TempChart readings={READINGS} />
        </section>
      </main>
      <Footer />
      <SiteEffects all palette extra={[{ kind: "section", label: "Style guide: scenes", href: "#process-scenes" }]} />
    </>
  );
}
