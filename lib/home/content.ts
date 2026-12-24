import type { PaletteItem } from "@/lib/data/palette";
import type { SceneKey } from "@/lib/stb/scenes";

/* The home page's typed content (was index.html + mainpage.js). */

/* ---------- Partners & Press ----------
   One card per partner organization; the strip of logos (PartnerStrip) is
   built from the same list, so a new partner is just a new entry here. The
   logo is a one-colour mask (`endorse-<mark>` in design.css). */
export interface Partner {
  mark: string;
  kicker: "Partner" | "Endorsement" | "Press";
  name: string;
  text: string;
  /** the logo and the "Visit" link; none for press without a link */
  href?: string;
  /** the logo link's aria-label */
  logoLabel?: string;
  /** the link under the blurb (logo-only partners have none) */
  linkText?: string;
}
export const PARTNERS: Partner[] = [
  {
    mark: "gg",
    kicker: "Partner",
    name: "Grassroots Grocery",
    href: "https://www.grassrootsgrocery.org/",
    logoLabel: "Grassroots Grocery website (opens in a new tab)",
    linkText: "Visit grassrootsgrocery.org",
    text: "A New York nonprofit fighting for dignified food access for all. Every Saturday, its volunteers rescue unsold fresh produce from the Hunts Point Market and bring it to neighbors who need it, through community-led food sites and community fridges: more than 3,000,000 pounds of produce so far.",
  },
  {
    mark: "camba",
    kicker: "Partner",
    name: "CAMBA",
    href: "https://camba.org/",
    logoLabel: "CAMBA website (opens in a new tab)",
    linkText: "Visit camba.org",
    text: "A Brooklyn nonprofit that began in 1977 as a small merchant association in Flatbush. Today its 170+ programs help more than 70,000 New Yorkers a year with housing, health, education, legal aid, and food: its Beyond Hunger Emergency Food Pantry serves nearly 16,000 people a month.",
  },
  {
    mark: "icna",
    kicker: "Partner",
    name: "ICNA Relief",
    href: "https://icnarelief.org/",
    logoLabel: "ICNA Relief website (opens in a new tab)",
    linkText: "Visit icnarelief.org",
    text: "A national nonprofit based in New Hyde Park, New York. Its Hunger Prevention program runs more than 46 food pantries across the country, serving thousands of people every month, along with hot-meal deliveries for neighbors who can’t reach them and food for children after school and on weekends.",
  },
  {
    mark: "onelove",
    kicker: "Partner",
    name: "One Love Community Fridge",
    href: "https://www.onelovecommunityfridge.org/",
    logoLabel: "One Love Community Fridge website (opens in a new tab)",
    linkText: "Visit onelovecommunityfridge.org",
    text: "A New York nonprofit bringing fresh, healthy food to its neighbors, led by “Respect, Dignity, and Health.” Since 2021 it has redirected more than 12 million pounds of excess food and served over 1 million meals. Its fridges in Flatbush and Gowanus are among the ones we stock.",
  },
  {
    mark: "cafcu",
    kicker: "Partner",
    name: "Cafeteria Culture",
    href: "https://cafeteriaculture.org/",
    logoLabel: "Cafeteria Culture website (opens in a new tab)",
    linkText: "Visit cafeteriaculture.org",
    text: "A New York nonprofit that, since 2009, has turned school cafeterias into hubs for student action on food waste and plastic pollution. Its Mindful Choice Meals cut cafeteria food waste by 35 to 50 percent, and its Plastic Free Lunch Day now reaches more than 4,000 schools across the country.",
  },
  {
    mark: "nbkma",
    kicker: "Partner",
    name: "North Brooklyn Mutual Aid",
    href: "https://nbkma.substack.com/",
    logoLabel: "North Brooklyn Mutual Aid newsletter (opens in a new tab)",
    linkText: "Visit nbkma.substack.com",
    text: "A volunteer network in Greenpoint and Williamsburg that started in March 2020 to connect neighbors hit by the pandemic with the volunteers and local groups who could help, and soon grew to hundreds of volunteers. Its projects include a community fridge on Nassau Avenue and NBK Essentials, which brings essential items and a weekly meal to unhoused neighbors.",
  },
  {
    // [TODO] Placeholder mark: the name set in the site's font. Replace with
    // Rescuing Leftover Cuisine's own logo (then run tools/emblems.py).
    mark: "rlc",
    kicker: "Partner",
    name: "Rescuing Leftover Cuisine",
    href: "https://www.rescuingleftovercuisine.org/",
    logoLabel: "Rescuing Leftover Cuisine website (opens in a new tab)",
    linkText: "Visit rescuingleftovercuisine.org",
    text: "A New York nonprofit, founded in 2013, whose volunteers pick up good food that restaurants and other businesses would otherwise throw away and bring it to shelters, soup kitchens and other local organizations. In 2023 alone it rescued almost 4 million pounds of food.",
  },
  /* [TODO] Placeholder mark: the NY State Senate seal was removed from this card. Replace with a logo the campaign has approved. */
  {
    mark: "senate",
    kicker: "Endorsement",
    name: "Larry He for State Senate",
    text: "Endorsed by Larry He for New York State Senate, backing our students’ work getting sealed, unopened surplus school food to the New Yorkers who need it.",
  },
  /* Press. Add an href + linkText to the piece once we have it. */
  {
    mark: "wapo",
    kicker: "Press",
    name: "The Washington Post",
    text: "Our founder’s letter in The Washington Post answered the opinion piece “How SNAP soda reform is improving health” with what we see on the ground: SNAP cuts have devastated families, and within hours of a food drop-off, the fridges at every one of our receiving sites are empty.",
  },
  {
    mark: "news12",
    kicker: "Press",
    name: "News 12 Brooklyn",
    href: "https://brooklyn.news12.com/stock-the-block-brooklyn-student-led-group-rescues-leftover-cafeteria-food-to-bridge-food-access-gaps-in-community",
    linkText: "Read the story on News 12",
    text: "News 12 Brooklyn profiled our student-led effort to stock community fridges and food pantries with sealed, unopened leftover cafeteria food. Planning began in April, our first delivery was Oct. 1, and in two months our 65 volunteers across Brooklyn high schools kept more than 3,000 pounds of food from going to waste. Students carry insulated bags with ice packs to fridges in neighborhoods with high SNAP enrollment, and the story notes our plans to expand to more schools and our work with Mayor Mamdani’s office and local food banks.",
  },
];

/* ---------- Our Process ---------- */
export interface Step {
  label: string;
  title: string;
  body: string;
  scene: SceneKey;
}
export const STEPS: Step[] = [
  {
    label: "Collect",
    title: "Collect sealed leftovers",
    body: "At the end of lunch, students go around and gather unopened, packaged food.",
    scene: "collect",
  },
  {
    label: "Pack",
    title: "Pack it in a cold box",
    body: "The food is weighed and packed into an insulated box with an ice pack, and the box gets its own tracking ID.",
    scene: "pack",
  },
  {
    label: "Deliver",
    title: "Walk it to a food bank/community fridge",
    body: "Students walk the box to a nearby food bank/community fridge, and the drop-off is confirmed on the spot.",
    scene: "walk",
  },
  {
    label: "Post",
    title: "Post it online",
    body: "Every delivery goes on our public delivery log, so anyone can see how much food was saved.",
    scene: "post",
  },
];
/** One full loop of a stage's scene. */
export const STAGE_MS = 6000;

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

/* ---------- Live impact ----------
   The last known totals, as of `at`, shown until the live ones load. Update
   them now and then so they're never far behind. */
export const IMPACT_TYPED = {
  lbs: 3632,
  count: 132,
  at: "2026-12-19",
  dateText: "December 19th, 2026",
};

/* ---------- Command palette: the home page's own sections ---------- */
export const HOME_PALETTE: PaletteItem[] = [
  {
    kind: "section",
    label: "Partners & Press",
    href: "#partners",
    keywords:
      "partner partners press news media endorsed endorsement grassroots grocery camba icna relief one love community fridge cafeteria culture cafcu north brooklyn mutual aid nbkma greenpoint williamsburg washington post larry he new york state senate support backers",
  },
  { kind: "section", label: "Learn more", href: "#learn" },
];
