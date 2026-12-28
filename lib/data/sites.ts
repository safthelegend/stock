/* School sites, their statuses, the receiving fridges and the boroughs
   (site.js SITES / SITE_STATUS / RECEIVING_SITES / BOROUGHS). One array:
   status lives on the record and every view (home list, map, partners,
   portal) is derived. Shared filter state: lib/stb/siteState.ts. */

export type SiteStatusKey = "active" | "conversation" | "target";

export type Borough =
  "Bronx" | "Brooklyn" | "Manhattan" | "Queens" | "Staten Island" | "Nassau County";

export interface Site {
  name: string;
  borough: Borough;
  status: SiteStatusKey;
  /** order they joined (delivering schools) */
  joined?: number;
  /** the RECEIVING_SITES fridges this school usually delivers to; the map
      draws a route to each */
  dropoffs?: string[];
  /** optional extra tag shown in the list */
  tag?: string;
}

export interface ReceivingSite {
  name: string;
  borough: Borough;
  status: "active";
  kind: "receiving";
  /** what it is; the partners page shows it in parentheses after the name,
      unless the name already says it */
  type: "fridge" | "pantry" | "food bank";
  /** a partner's own group of sites, listed under its own heading */
  group?: string;
  /** street address, shown for grouped sites */
  address?: string;
}

export const SITES: Site[] = [
  /* Delivering, in the order they joined. */
  {
    name: "Stuyvesant High School",
    borough: "Manhattan",
    status: "active",
    joined: 1,
    dropoffs: ["Essex Market Community Fridge"],
  },
  {
    name: "Midwood High School",
    borough: "Brooklyn",
    status: "active",
    joined: 2,
    dropoffs: ["Flatbush Community Fridge", "Rogers Avenue Community Fridge"],
  },
  {
    name: "Brooklyn Technical High School",
    borough: "Brooklyn",
    status: "active",
    joined: 3,
    dropoffs: ["Classon Community Fridge", "Gowanus Community Fridge"],
  },
  {
    name: "Bronx High School of Science",
    borough: "Bronx",
    status: "active",
    joined: 4,
    dropoffs: ["The Friendly Fridge BX"],
  },
  {
    name: "Benjamin N. Cardozo High School",
    borough: "Queens",
    status: "active",
    joined: 5,
    dropoffs: ["Woodside Ave Community Fridge", "Ar Rahman Pantry"],
  },
  {
    name: "Aviation High School",
    borough: "Queens",
    status: "active",
    joined: 6,
    dropoffs: ["Woodside Ave Community Fridge"],
  },
  {
    name: "William Cullen Bryant High School",
    borough: "Queens",
    status: "active",
    joined: 7,
    dropoffs: ["Al-Hikmah Mosque Community Fridge"],
  },
  {
    name: "Rachel Carson High School for Coastal Studies",
    borough: "Brooklyn",
    status: "active",
    joined: 8,
    dropoffs: ["ICNA Relief Food Bank"],
  },
  /* Our first school outside the city. Add its dropoffs once settled. */
  {
    name: "New Hyde Park Memorial High School",
    borough: "Nassau County",
    status: "active",
    joined: 9,
  },
  { name: "NYCMC Wellspring Schools", borough: "Queens", status: "active", joined: 10 },
  { name: "James Madison High School", borough: "Brooklyn", status: "target" },
];

export const SITE_STATUS: { key: SiteStatusKey; label: string; note: string }[] = [
  {
    key: "active",
    label: "Delivering",
    note: "Partner school. Food is moving, and every delivery is on the public log.",
  },
  {
    key: "conversation",
    label: "In talks",
    note: "Talking with staff or administration about starting. Nothing is running yet.",
  },
  {
    key: "target",
    label: "Planned",
    note: "Schools we plan to reach next. They have not agreed to anything, and listing one here is not a claim that they have.",
  },
];

/** The delivery sites partner schools deliver to: community fridges,
    food banks and food pantries (pinned on the map). Each name matches a `title` in
    lib/data/dropoffs.ts, which holds their addresses. They are not schools, so they stay out
    of SITES. */
export const RECEIVING_SITES: ReceivingSite[] = [
  {
    name: "Essex Market Community Fridge",
    borough: "Manhattan",
    status: "active",
    kind: "receiving",
    type: "fridge",
  },
  {
    name: "Flatbush Community Fridge",
    borough: "Brooklyn",
    status: "active",
    kind: "receiving",
    type: "fridge",
  },
  {
    name: "Gowanus Community Fridge",
    borough: "Brooklyn",
    status: "active",
    kind: "receiving",
    type: "fridge",
  },
  {
    name: "Classon Community Fridge",
    borough: "Brooklyn",
    status: "active",
    kind: "receiving",
    type: "fridge",
  },
  {
    name: "The Friendly Fridge BX",
    borough: "Bronx",
    status: "active",
    kind: "receiving",
    type: "fridge",
  },
  {
    name: "Woodside Ave Community Fridge",
    borough: "Queens",
    status: "active",
    kind: "receiving",
    type: "fridge",
  },
  {
    name: "Al-Hikmah Mosque Community Fridge",
    borough: "Queens",
    status: "active",
    kind: "receiving",
    type: "fridge",
  },
  {
    name: "Steinway Community Fridge",
    borough: "Queens",
    status: "active",
    kind: "receiving",
    type: "fridge",
  },
  {
    name: "ICNA Relief Food Bank",
    borough: "Brooklyn",
    status: "active",
    kind: "receiving",
    type: "food bank",
  },
  {
    name: "Rogers Avenue Community Fridge",
    borough: "Brooklyn",
    status: "active",
    kind: "receiving",
    type: "fridge",
  },
  {
    name: "MUNA Center of Jamaica, Masjid Ar-Rayyan",
    borough: "Queens",
    status: "active",
    kind: "receiving",
    type: "pantry",
  },
  {
    name: "Ar Rahman Pantry",
    borough: "Queens",
    status: "active",
    kind: "receiving",
    type: "pantry",
  },
  /* North Brooklyn Mutual Aid's fridges. group puts them under their own
     heading on the partners page. */
  {
    name: "SPARŚA Greenpoint",
    borough: "Brooklyn",
    status: "active",
    kind: "receiving",
    type: "fridge",
    group: "North Brooklyn Mutual Aid",
    address: "1006 Manhattan Ave",
  },
  {
    name: "Greenpoint Library",
    borough: "Brooklyn",
    status: "active",
    kind: "receiving",
    type: "fridge",
    group: "North Brooklyn Mutual Aid",
    address: "107 Norman Ave",
  },
  {
    name: "Cooper Park Community Center",
    borough: "Brooklyn",
    status: "active",
    kind: "receiving",
    type: "fridge",
    group: "North Brooklyn Mutual Aid",
    address: "76 Kingsland Ave",
  },
  {
    name: "Leonard Library",
    borough: "Brooklyn",
    status: "active",
    kind: "receiving",
    type: "fridge",
    group: "North Brooklyn Mutual Aid",
    address: "81 Devoe St",
  },
];

/** How many schools are delivering now; every count on the site uses this. */
export const DELIVERING_COUNT = SITES.filter((s) => s.status === "active").length;

const NUMBER_WORDS = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
  "twenty",
];
/** 10 -> "ten"; numbers past twenty stay as digits. */
export function numberWord(n: number): string {
  return NUMBER_WORDS[n] ?? String(n);
}
