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
  /** name of the RECEIVING_SITES fridge the map draws this school's route to */
  dropoff?: string;
  /** optional extra tag shown in the list */
  tag?: string;
}

export interface ReceivingSite {
  name: string;
  borough: Borough;
  status: "active";
  kind: "receiving";
  /** what it is; the partners page shows it in parentheses after the name,
      unless the name already says "fridge" */
  type: "fridge" | "pantry";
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
    dropoff: "Essex Market Community Fridge",
  },
  {
    name: "Midwood High School",
    borough: "Brooklyn",
    status: "active",
    joined: 2,
    dropoff: "Brooklyn community fridge",
  },
  {
    name: "Brooklyn Technical High School",
    borough: "Brooklyn",
    status: "active",
    joined: 3,
    dropoff: "Classon Community Fridge",
  },
  {
    name: "Bronx High School of Science",
    borough: "Bronx",
    status: "active",
    joined: 4,
    dropoff: "The Friendly Fridge BX",
  },
  {
    name: "Benjamin N. Cardozo High School",
    borough: "Queens",
    status: "active",
    joined: 5,
    dropoff: "Woodside Ave Community Fridge",
  },
  {
    name: "Aviation High School",
    borough: "Queens",
    status: "active",
    joined: 6,
    dropoff: "Woodside Ave Community Fridge",
  },
  {
    name: "William Cullen Bryant High School",
    borough: "Queens",
    status: "active",
    joined: 7,
    dropoff: "Al-Hikmah Mosque Community Fridge",
  },
  {
    name: "Rachel Carson High School for Coastal Studies",
    borough: "Brooklyn",
    status: "active",
    joined: 8,
    dropoff: "ICNA Relief Community Fridge",
  },
  /* Our first school outside the city. Add its dropoff once settled. */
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

/** The note shown under the list when no status filter is active. */
export const SITES_ALL_NOTE =
  "Every school carries an explicit status. Target sites are schools we intend to approach; they have not agreed to anything, and listing one here is not a claim that they have.";

/** The delivery sites partner schools deliver to: community fridges and
    food pantries (pinned on the map). They are not schools, so they stay out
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
    name: "Brooklyn community fridge",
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
    name: "ICNA Relief Community Fridge",
    borough: "Brooklyn",
    status: "active",
    kind: "receiving",
    type: "fridge",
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
  /* North Brooklyn Mutual Aid's fridges. group puts them under their own
     heading on the partners page. */
  {
    name: "SPARŚA Greenpoint",
    borough: "Brooklyn",
    status: "active",
    kind: "receiving",
    type: "fridge",
    group: "North Brooklyn Mutual Aid",
    address: "1066 Manhattan Ave",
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
/** The first one, for older callers. */
export const RECEIVING_SITE = RECEIVING_SITES[0];

/** The five boroughs, plus Nassau County for our Long Island school. */
export const BOROUGHS: Borough[] = [
  "Bronx",
  "Brooklyn",
  "Manhattan",
  "Queens",
  "Staten Island",
  "Nassau County",
];

export function statusLabel(key: string): { label: string; note: string } {
  return SITE_STATUS.find((s) => s.key === key) || { label: key, note: "" };
}
