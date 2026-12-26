import type { PaletteItem } from "@/lib/data/palette";
import type { SceneKey } from "@/lib/stb/scenes";

/* The home page's typed content (was index.html + mainpage.js). */

/* ---------- How it works ---------- */
export interface Step {
  title: string;
  body: string;
  scene: SceneKey;
}
export const STEPS: Step[] = [
  {
    title: "Collect sealed leftovers",
    body: "At the end of lunch, students go around and gather unopened, packaged food.",
    scene: "collect",
  },
  {
    title: "Pack it in a cold box",
    body: "The food is weighed and packed into an insulated box with an ice pack, and the box gets its own tracking ID.",
    scene: "pack",
  },
  {
    title: "Walk it to a food bank/community fridge",
    body: "Students walk the box to a nearby food bank/community fridge, and the drop-off is confirmed on the spot.",
    scene: "walk",
  },
  {
    title: "Post it online",
    body: "Every delivery goes on our public delivery log, so anyone can see how much food was saved.",
    scene: "post",
  },
];

/* ---------- Food safety: the sample trip ---------- */
export interface ColdReading {
  t: string;
  note: string;
  temp: number;
}
export const COLD: ColdReading[] = [
  { t: "1:42 pm", note: "packed", temp: 36 },
  { t: "2:05 pm", note: "on the way", temp: 38 },
  { t: "2:28 pm", note: "handoff", temp: 43 },
  { t: "2:51 pm", note: "delivered", temp: 39 },
];
export const SAFE_MAX = 41;
/** The ice-pack what-if: every reading this much colder. */
export const ICE_DROP_F = 4;

/* ---------- Command palette: the home page's own sections ---------- */
export const HOME_PALETTE: PaletteItem[] = [
  {
    kind: "section",
    label: "Partners & Press",
    href: "#partners",
    keywords:
      "partner partners press news media endorsed endorsement grassroots grocery camba icna relief one love community fridge cafeteria culture cafcu north brooklyn mutual aid nbkma greenpoint williamsburg washington post larry he new york state senate support backers",
  },
];
