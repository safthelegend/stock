import LiveTracker from "@/components/home/LiveTracker";
import FridgeDoor from "@/components/preview/FridgeDoor";
import PantryShelf from "@/components/preview/PantryShelf";
import PageSetup from "@/components/site/PageSetup";
import { MOODS, moodBox } from "@/lib/stb/moods";
import type { Metadata } from "next";

/* Three ideas for the home page's live tracker, side by side, to choose
   from. Not linked from anywhere, not in the sitemap, not for search. */

export const metadata: Metadata = {
  title: { absolute: "Tracker ideas: Stock The Block" },
  robots: { index: false, follow: false },
};

const IDEAS = [
  { name: "A. The receipt", note: "On the home page now.", el: <LiveTracker key="a" /> },
  { name: "B. The pantry shelf", note: "Fills up one box at a time.", el: <PantryShelf key="b" /> },
  { name: "C. The fridge door", note: "Notes held up by magnets.", el: <FridgeDoor key="c" /> },
];

export default function PreviewPage() {
  return (
    <>
      <PageSetup
        sheets={["site", "design", "cardboard"]}
        css="app/preview/preview.css"
        lateCss="app/home-late.css"
        bodyClass="has-cover home"
        bodyAttrs={{ "data-cover": "green" }}
      />
      <main className="ideas">
        <h1>Three live trackers</h1>
        <p>All three read the real delivery log.</p>
        <ul>
          {IDEAS.map((i) => (
            <li key={i.name}>
              <h2>{i.name}</h2>
              <p>{i.note}</p>
              <div className="hero-art">{i.el}</div>
            </li>
          ))}
        </ul>
      </main>
      <section className="moods" aria-labelledby="moodsHd">
        <h2 id="moodsHd">Six moods for the box</h2>
        <ul>
          {Object.entries(MOODS).map(([name, m]) => (
            <li key={name}>
              <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: moodBox(name) }} />
              <h3>{name}</h3>
              <p>{m.note}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
