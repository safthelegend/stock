import { EMBLEMS } from "@/lib/data/emblems";

/* Partners & Press (/partners, partners.html): the organization and press
   cards, and the stickers on the cover's box. The cards use the same
   .endorse-card / .endorse-mark styles as the home page (design.css); when
   you add one there, add it here too. The school and fridge lists are not
   here: they are drawn from SITES and RECEIVING_SITES (lib/data/sites.ts). */

export interface EndorseCard {
  /** the tape label: "Partner", "Endorsement", "Press" */
  kicker: string;
  name: string;
  /** the .endorse-mark modifier, e.g. "endorse-gg" */
  mark: string;
  text: string;
  /** the logo sticker links here (with logoLabel as its accessible name) */
  logoHref?: string;
  logoLabel?: string;
  /** the underlined link under the text */
  link?: { href: string; text: string };
}

export const PARTNER_ORGS: EndorseCard[] = [
  {
    kicker: "Partner",
    name: "Grassroots Grocery",
    mark: "endorse-gg",
    logoHref: "https://www.grassrootsgrocery.org/",
    logoLabel: "Grassroots Grocery website (opens in a new tab)",
    text: "A New York nonprofit fighting for dignified food access for all. Every Saturday, its volunteers rescue unsold fresh produce from the Hunts Point Market and bring it to neighbors who need it, through community-led food sites and community fridges: more than 3,000,000 pounds of produce so far.",
    link: { href: "https://www.grassrootsgrocery.org/", text: "Visit grassrootsgrocery.org" },
  },
  {
    kicker: "Partner",
    name: "CAMBA",
    mark: "endorse-camba",
    logoHref: "https://camba.org/",
    logoLabel: "CAMBA website (opens in a new tab)",
    text: "A Brooklyn nonprofit that began in 1977 as a small merchant association in Flatbush. Today its 170+ programs help more than 70,000 New Yorkers a year with housing, health, education, legal aid, and food: its Beyond Hunger Emergency Food Pantry serves nearly 16,000 people a month.",
    link: { href: "https://camba.org/", text: "Visit camba.org" },
  },
  {
    kicker: "Partner",
    name: "ICNA Relief",
    mark: "endorse-icna",
    logoHref: "https://icnarelief.org/",
    logoLabel: "ICNA Relief website (opens in a new tab)",
    text: "A national nonprofit based in New Hyde Park, New York. Its Hunger Prevention program runs more than 46 food pantries across the country, serving thousands of people every month, along with hot-meal deliveries for neighbors who can’t reach them and food for children after school and on weekends.",
    link: { href: "https://icnarelief.org/", text: "Visit icnarelief.org" },
  },
  {
    kicker: "Partner",
    name: "One Love Community Fridge",
    mark: "endorse-onelove",
    logoHref: "https://www.onelovecommunityfridge.org/",
    logoLabel: "One Love Community Fridge website (opens in a new tab)",
    text: "A New York nonprofit bringing fresh, healthy food to its neighbors, led by “Respect, Dignity, and Health.” Since 2021 it has redirected more than 12 million pounds of excess food and served over 1 million meals. Its fridges in Flatbush and Gowanus are among the ones we stock.",
    link: {
      href: "https://www.onelovecommunityfridge.org/",
      text: "Visit onelovecommunityfridge.org",
    },
  },
  {
    kicker: "Partner",
    name: "Cafeteria Culture",
    mark: "endorse-cafcu",
    logoHref: "https://cafeteriaculture.org/",
    logoLabel: "Cafeteria Culture website (opens in a new tab)",
    text: "A New York nonprofit that, since 2009, has turned school cafeterias into hubs for student action on food waste and plastic pollution. Its Mindful Choice Meals cut cafeteria food waste by 35 to 50 percent, and its Plastic Free Lunch Day now reaches more than 4,000 schools across the country.",
    link: { href: "https://cafeteriaculture.org/", text: "Visit cafeteriaculture.org" },
  },
  {
    kicker: "Partner",
    name: "City Youth Network",
    mark: "endorse-cyn",
    logoHref: "https://www.instagram.com/cityyouthnetwork/",
    logoLabel: "City Youth Network on Instagram (opens in a new tab)",
    text: "A student-run organization dedicated to empowering NYC youth and their families. City Youth Network generously gave us $250 to cover our materials costs.",
    link: {
      href: "https://www.instagram.com/cityyouthnetwork/",
      text: "Visit @cityyouthnetwork on Instagram",
    },
  },
  {
    kicker: "Partner",
    name: "North Brooklyn Mutual Aid",
    mark: "endorse-nbkma",
    logoHref: "https://nbkma.substack.com/",
    logoLabel: "North Brooklyn Mutual Aid newsletter (opens in a new tab)",
    text: "A volunteer network in Greenpoint and Williamsburg that started in March 2020 to connect neighbors hit by the pandemic with the volunteers and local groups who could help, and soon grew to hundreds of volunteers. Its projects include a community fridge on Nassau Avenue and NBK Essentials, which brings essential items and a weekly meal to unhoused neighbors.",
    link: { href: "https://nbkma.substack.com/", text: "Visit nbkma.substack.com" },
  },
  {
    // [TODO] Placeholder mark: the name set in the site's font. Replace with
    // Rescuing Leftover Cuisine's own logo (then run tools/emblems.py).
    kicker: "Partner",
    name: "Rescuing Leftover Cuisine",
    mark: "endorse-rlc",
    logoHref: "https://www.rescuingleftovercuisine.org/",
    logoLabel: "Rescuing Leftover Cuisine website (opens in a new tab)",
    text: "A New York nonprofit, founded in 2013, whose volunteers pick up good food that restaurants and other businesses would otherwise throw away and bring it to shelters, soup kitchens and other local organizations. In 2023 alone it rescued almost 4 million pounds of food.",
    link: {
      href: "https://www.rescuingleftovercuisine.org/",
      text: "Visit rescuingleftovercuisine.org",
    },
  },
  {
    // [TODO] Placeholder mark: the NY State Senate seal was removed from this
    // card. Replace with a logo the campaign has approved.
    kicker: "Endorsement",
    name: "Larry He for State Senate",
    mark: "endorse-senate",
    text: "Endorsed by Larry He for New York State Senate, backing our students’ work getting sealed, unopened surplus school food to the New Yorkers who need it.",
  },
];

/* Press. Add a link to the piece once we have it. */
export const PRESS: EndorseCard[] = [
  {
    kicker: "Press",
    name: "The Washington Post",
    mark: "endorse-wapo",
    text: "Our founder’s letter in The Washington Post answered the opinion piece “How SNAP soda reform is improving health” with what we see on the ground: SNAP cuts have devastated families, and within hours of a food drop-off, the fridges at every one of our receiving sites are empty.",
  },
  {
    kicker: "Press",
    name: "News 12 Brooklyn",
    mark: "endorse-news12",
    text: "News 12 Brooklyn profiled our student-led effort to stock community fridges and food pantries with sealed, unopened leftover cafeteria food. Planning began in April, our first delivery was Oct. 1, and in two months our 65 volunteers across Brooklyn high schools kept more than 3,000 pounds of food from going to waste. Students carry insulated bags with ice packs to fridges in neighborhoods with high SNAP enrollment, and the story notes our plans to expand to more schools and our work with Mayor Mamdani’s office and local food banks.",
    link: {
      href: "https://brooklyn.news12.com/stock-the-block-brooklyn-student-led-group-rescues-leftover-cafeteria-food-to-bridge-food-access-gaps-in-community",
      text: "Read the story on News 12",
    },
  },
];

/** A sticker on the cover's box: centre (x, y) and width w in % of the art's
    width, aspect ratio ar, tilt r (deg), sticker/ink colours sb/si, padding. */
export interface CoverSticker {
  mark: string;
  x: number;
  y: number;
  w: number;
  ar?: number;
  r: number;
  sb?: string;
  si: string;
  pad?: number;
  round?: boolean;
  peel?: boolean;
}

/* In the order they slap on (the first two as the page arrives). */
export const COVER_STICKERS: CoverSticker[] = [
  { mark: "endorse-gg", x: 36, y: 33, w: 31, ar: 2.6, r: -6, si: "#2E5A22" },
  {
    mark: "endorse-onelove",
    x: 84,
    y: 49,
    w: 19,
    r: 9,
    sb: "#E8871E",
    si: "#2B170A",
    pad: 2.6,
    round: true,
    peel: true,
  },
  { mark: "endorse-camba", x: 17, y: 53, w: 17, ar: 1.15, r: -11, sb: "#F6E7B9", si: "#3A2416" },
  { mark: "endorse-icna", x: 31, y: 70, w: 29, ar: 2.4, r: 4, si: "#A0501A", peel: true },
  { mark: "endorse-cafcu", x: 68, y: 70, w: 26, ar: 2.1, r: -5, sb: "#2E5A22", si: "#EAF2DE" },
  { mark: "endorse-wapo", x: 71, y: 22, w: 17, ar: 1.3, r: 5, si: "#1D1D1F" },
  {
    mark: "endorse-news12",
    x: 13,
    y: 32,
    w: 14,
    r: -14,
    sb: "#F6E7B9",
    si: "#2E5A22",
    pad: 2.4,
    round: true,
  },
];

/* School logos live with the team emblems, under slightly different names. */
const SCHOOL_LOGOS: Record<string, string> = {};
for (const e of EMBLEMS) SCHOOL_LOGOS[e.name] = SCHOOL_LOGOS[e.full] = e.logo;
SCHOOL_LOGOS["Rachel Carson High School for Coastal Studies"] =
  SCHOOL_LOGOS["Rachel Carson High School"];

/** The emblem mask for a SITES school name, or "" if it has none. */
export function schoolLogo(name: string): string {
  return SCHOOL_LOGOS[name] || "";
}
