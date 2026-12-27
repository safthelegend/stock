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
    title: "Find a community fridge",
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
      "Walk in pairs. A route should take under thirty minutes. People count on the fridge being filled, so pick students who show up.",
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
    key: "fridge",
    name: "A fridge",
    need: "A community fridge on that route with room for your food.",
    pos: { x: 80, y: 9, w: 21, r: "4deg" },
  },
  {
    key: "sensor",
    name: "A sensor",
    need: "We give you this one. It tracks the temperature in the box.",
    pos: { x: 87, y: 46, w: 21, r: "7deg" },
  },
];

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
    keywords: "people route fridge sensor",
  },
  { kind: "section", label: "Get involved", href: "#join-cta", keywords: "contact signup" },
  {
    kind: "section",
    label: "School sites",
    href: "#sites",
    keywords: "schools delivering partner in talks planned",
  },
];
