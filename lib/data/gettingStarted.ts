import type { KitArtKey } from "@/lib/data/kitArt";
import type { PaletteItem } from "@/lib/data/palette";
import type { IconName } from "@/lib/stb/icons";

/* Content of the Getting Started page (/getting-started). */

/** A run of text; "unverified" runs are marked as planned / not yet true. */
export type Run = string | { unverified: string };

export interface GsStep {
  num: string;
  title: string;
  body: string;
  /** the text shown when the row is opened */
  detail: Run[];
  icon: IconName;
}

export const GS_STEPS: GsStep[] = [
  {
    num: "1",
    title: "See what’s left after lunch",
    body: "Only sealed food and whole fruit counts. If it’s been opened or served, leave it.",
    detail: [
      "Go around at the end of a lunch period and look for unopened milk, sealed snack packs and whole fruit nobody picked up. If there’s almost nothing, wait before you set up a route.",
    ],
    icon: "package",
  },
  {
    num: "2",
    title: "Find a pantry or fridge",
    body: "It should be close enough to walk to.",
    detail: [
      "Students carry the boxes on foot the same afternoon, so pick a place your team can reach and still make their bus.",
    ],
    icon: "handshake",
  },
  {
    num: "3",
    title: "Get a temperature sensor from us",
    body: "We provide it. You don’t have to buy or build anything.",
    detail: [
      "The sensor rides in the box and records how cold the food stays on the way. Tell us when you’re ready to start and we’ll get one to you.",
    ],
    icon: "cpu",
  },
  {
    num: "4",
    title: "Find two or three students",
    body: "They need to be free on the same day every week.",
    detail: [
      "Walk in pairs. A route should take under thirty minutes. One missed pickup teaches a pantry not to count on you, so pick people who show up.",
    ],
    icon: "users",
  },
  {
    num: "5",
    title: "Log every box",
    body: "Write down the date, the school, where it went and how much it weighed.",
    detail: [
      "Log it in the member portal after the drop-off. An admin checks it, and then it shows up on our public delivery log.",
    ],
    icon: "clipboard-check",
  },
];

export interface KitItem {
  key: KitArtKey;
  /** the cover tag and the "What you'll need" name */
  name: string;
  /** "What you'll need" text */
  need: string;
  /** cover placement (--x, --y, --w, --r) */
  pos: { x: number; y: number; w: number; r: string };
}

export const GS_KIT: KitItem[] = [
  {
    key: "people",
    name: "People",
    need: "Two or three students with the same slot every week.",
    pos: { x: 13, y: 46, w: 21, r: "-8deg" },
  },
  {
    key: "route",
    name: "A route",
    need: "Under thirty minutes out and back, so the team still makes their bus.",
    pos: { x: 21, y: 11, w: 22, r: "-6deg" },
  },
  {
    key: "site",
    name: "A drop-off",
    need: "A pantry or fridge on that route with room for cold food the same day.",
    pos: { x: 80, y: 9, w: 21, r: "4deg" },
  },
  {
    key: "sensor",
    name: "A sensor",
    need: "We give you this one. It tracks the temperature in the box.",
    pos: { x: 87, y: 46, w: 21, r: "7deg" },
  },
];

/** The checklist in four lines, for the card. */
export const INTAKE_SHORT = [
  "The ID on the box matches the delivery log",
  "The food stayed at 41°F or colder the whole way",
  "The weight matches what the school logged",
  "Sign for it",
];

/** The intake checklist: shown in the card, downloaded and copied as-is. */
export const INTAKE_CHECKLIST =
  "STOCK THE BLOCK: INTAKE WORKFLOW\nFor pantry staff and volunteers, at delivery\n\nWhen a delivery arrives, work through this checklist before signing\noff. Do not close out the manifest line until all four are confirmed.\n\n  1. CONFIRM THE BOX ID\n     Match the box ID on the delivery to the corresponding line on the\n     delivery manifest. If there's no matching line, don't accept the\n     box as a normal delivery. Flag it instead.\n\n  2. CONFIRM THE COLD-CHAIN LOG\n     Check the box's temperature log from the sensor. The load\n     needs to have stayed at or below 41°F throughout, the same \"in\n     range\" threshold used on the site's cold-chain readout. If any\n     reading is above 41°F, the box is \"danger zone,\" not \"in range.\"\n     Flag it and use your own judgment (and your health department's\n     guidance) before distributing that food.\n\n     If a box arrives with no sensor, it has no temperature record.\n     Treat it as unverified and use your own judgment before\n     distributing it.\n\n  3. CONFIRM THE COUNT / WEIGHT\n     Check that the item count or weight in front of you matches what\n     was logged before the box left the school. Note any discrepancy;\n     don't silently correct the manifest number to match what arrived.\n\n  4. SIGN TO CLOSE OUT THE MANIFEST LINE\n     Once 1–3 are confirmed, sign to close out the line. This is what\n     moves the delivery from \"en route\" to \"received\" on the public\n     log. Corrections after this point append as new lines rather than\n     editing the closed entry, so the record doesn't get quietly changed\n     after the fact.\n\nIf something doesn't check out (box ID doesn't match, temperature log\nshows a danger-zone reading, count is off) don't sign it off as a\nclean delivery. Flag it. The whole point of the public log is that it's\ncheckable; a flagged delivery is more useful than a clean-looking one\nthat wasn't actually clean.";

/** This page's own command palette entries (DEFAULT_PALETTE comes first). */
export const GS_PALETTE: PaletteItem[] = [
  {
    kind: "section",
    label: "The sequence: five things in order",
    href: "#sequence",
    keywords: "steps order checklist",
  },
  {
    kind: "section",
    label: "Pickup cadence",
    href: "#cadence",
    keywords: "weekly daily schedule frequency",
  },
  {
    kind: "section",
    label: "What you'll need",
    href: "#needs",
    keywords: "people route pantry sensor",
  },
  {
    kind: "section",
    label: "Source documents",
    href: "#documents",
    keywords: "templates documents copy download",
  },
  { kind: "section", label: "Get involved", href: "#join-cta", keywords: "contact signup" },
  {
    kind: "section",
    label: "School sites",
    href: "#sites",
    keywords: "schools delivering partner in talks planned",
  },
];
