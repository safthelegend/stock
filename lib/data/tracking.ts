import type { SceneKey } from "@/lib/stb/scenes";

/* The four steps on the tracking page (/tracking). */

/** A run of text: plain, a temperature (°F, shown in the reader's units),
    a link to another page, or inline code. */
export type TrkRun = string | { degF: number } | { href: string; text: string } | { code: string };

export interface TrkStep {
  scene: SceneKey;
  title: string;
  body: TrkRun[];
  facts: TrkRun[][];
  note?: string;
}

export const TRK_STEPS: TrkStep[] = [
  {
    scene: "collect",
    title: "Collect sealed leftovers",
    body: [
      "At the end of lunch, student volunteers go around and gather the unopened, packaged food left over.",
    ],
    facts: [["Sealed and unopened only"], ["At our partner schools"]],
  },
  {
    scene: "pack",
    title: "Pack it in a cold box",
    body: [
      "The food is weighed and packed into an insulated box with an ice pack, which keeps it at ",
      { degF: 41 },
      " or colder. The box gets its own tracking ID, written on its label.",
    ],
    facts: [
      ["Ice pack in every box"],
      ["Weighed before it leaves"],
      ["ID like ", { code: "STB-7K3Q9M" }],
    ],
  },
  {
    scene: "walk",
    title: "Walk it to a community fridge",
    body: [
      "Students walk the box to a community fridge near their school the same afternoon, and the drop-off is confirmed on the spot.",
    ],
    facts: [["A fridge near the school"], ["Same-afternoon handoff"]],
  },
  {
    scene: "post",
    title: "Post it online",
    body: [
      "The volunteer logs the delivery in our member portal: the date, the weight, the foods, and where it came from and went. An admin checks it, and then it counts on the public ",
      { href: "/log", text: "delivery log" },
      ".",
    ],
    facts: [["Checked by an admin"], ["Public for anyone to see"]],
    note: "The public log shows each delivery’s date, weight, number of foods and the school it came from. Volunteers’ names stay private.",
  },
];

/** The totals typed in as a fallback until the public log answers. */
export const TRK_FALLBACK_TOTALS = { lbs: 1016, count: 40 };
