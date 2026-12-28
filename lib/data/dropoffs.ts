import type { Borough } from "./sites";

/* Every place a delivery can go. The portal's form, the public "Find a fridge"
   page and the volunteers' directions all read this one list.

   Add a place by adding an entry. `name` is what gets saved with each delivery
   (and shown on the public log), so never rename one that's been used; `title`
   and everything else can change. Look the pin up from the street address, then
   run `npm run transit` to make directions to it. A place shows up on the
   public page by itself once a verified delivery to it is on the log. */
export interface Dropoff {
  name: string;
  /** shown instead of `name` when the saved one turned out wrong (siteLabel) */
  label?: string;
  /** what the public pages call it; also its name on the home page map */
  title: string;
  /** its link: /fridges#slug. Keep it once it's public. */
  slug: string;
  kind: "fridge" | "pantry" | "food bank";
  address: string;
  area: string;
  borough: Borough;
  lat: number;
  lon: number;
  org: string;
  host?: string;
  /** opening hours, only once someone has confirmed them: "Open 24/7" */
  hours?: string;
  /** has had a delivery: listed before the log loads (or if it can't) */
  stocked?: true;
}

export const DROPOFFS: Dropoff[] = [
  {
    name: "Community Fridge – Bed-Stuy (Lewis Ave)",
    title: "Lewis Ave Community Fridge",
    slug: "bed-stuy-lewis",
    kind: "fridge",
    address: "173 Lewis Ave, Brooklyn, NY 11221",
    area: "Bed-Stuy",
    borough: "Brooklyn",
    lat: 40.69071,
    lon: -73.9363,
    org: "One Love Community Fridge",
    host: "Cafe Botani",
  },
  {
    name: "Community Fridge – Bed-Stuy (Tompkins Ave)",
    title: "Tompkins Ave Community Fridge",
    slug: "bed-stuy-tompkins",
    kind: "fridge",
    address: "343 Tompkins Ave, Brooklyn, NY 11216",
    area: "Bed-Stuy",
    borough: "Brooklyn",
    lat: 40.68609,
    lon: -73.94419,
    org: "One Love Community Fridge",
    host: "Sincerely Tommy",
  },
  {
    name: "Community Fridge – Bed-Stuy (Gates Ave)",
    title: "Gates Ave Community Fridge",
    slug: "bed-stuy-gates",
    kind: "fridge",
    address: "477 Gates Ave, Brooklyn, NY 11216",
    area: "Bed-Stuy",
    borough: "Brooklyn",
    lat: 40.68675,
    lon: -73.94796,
    org: "One Love Community Fridge",
    host: "Little Grenjai",
  },
  {
    name: "Community Fridge – Bushwick",
    title: "Bushwick Community Fridge",
    slug: "bushwick",
    kind: "fridge",
    address: "219 McKibbin St, Brooklyn, NY 11206",
    area: "Bushwick",
    borough: "Brooklyn",
    lat: 40.7055,
    lon: -73.93892,
    org: "One Love Community Fridge",
    host: "Sure We Can",
  },
  {
    name: "Community Fridge – East Williamsburg",
    title: "East Williamsburg Community Fridge",
    slug: "east-williamsburg",
    kind: "fridge",
    address: "65 Scholes St, Brooklyn, NY 11206",
    area: "East Williamsburg",
    borough: "Brooklyn",
    lat: 40.70861,
    lon: -73.9476,
    org: "One Love Community Fridge",
    host: "HAVEN Boxing",
  },
  {
    name: "Community Fridge – Flatbush",
    title: "Flatbush Community Fridge",
    slug: "flatbush",
    kind: "fridge",
    address: "1596 Church Ave, Brooklyn, NY 11226",
    area: "Flatbush",
    borough: "Brooklyn",
    lat: 40.64859,
    lon: -73.96501,
    org: "One Love Community Fridge",
    host: "B’ShERT",
    stocked: true,
  },
  {
    name: "Community Fridge – Gowanus",
    title: "Gowanus Community Fridge",
    slug: "gowanus",
    kind: "fridge",
    address: "303 Bond St, Brooklyn, NY 11231",
    area: "Gowanus",
    borough: "Brooklyn",
    lat: 40.68006,
    lon: -73.98923,
    org: "One Love Community Fridge",
    host: "Van Alen Institute",
    stocked: true,
  },
  {
    name: "Community Fridge – Upper West Side",
    title: "Upper West Side Community Fridge",
    slug: "upper-west-side",
    kind: "fridge",
    address: "801 Amsterdam Ave, New York, NY 10025",
    area: "Upper West Side",
    borough: "Manhattan",
    lat: 40.79609,
    lon: -73.96851,
    org: "One Love Community Fridge",
    host: "Ryan Health",
  },
  {
    name: "Community Fridge – Lower East Side (Essex Market)",
    title: "Essex Market Community Fridge",
    slug: "essex-market",
    kind: "fridge",
    address: "220 Broome St, New York, NY 10002",
    area: "Lower East Side",
    borough: "Manhattan",
    lat: 40.7178,
    lon: -73.989,
    org: "Essex Market Community Fridge",
    stocked: true,
  },
  {
    name: "Community Fridge – Prospect Heights (Classon)",
    title: "Classon Community Fridge",
    slug: "classon",
    kind: "fridge",
    address: "543 Grand Ave, Brooklyn, NY 11238",
    area: "Prospect Heights",
    borough: "Brooklyn",
    lat: 40.67901,
    lon: -73.96161,
    org: "Classon Community Fridge",
  },
  {
    name: "Community Fridge – Riverdale (The Friendly Fridge BX)",
    title: "The Friendly Fridge BX",
    slug: "friendly-fridge-bx",
    kind: "fridge",
    address: "4670 Manhattan College Pkwy, Bronx, NY 10471",
    area: "Riverdale",
    borough: "Bronx",
    lat: 40.8906,
    lon: -73.8982,
    org: "The Friendly Fridge BX",
  },
  {
    name: "Community Fridge – Elmhurst (Woodside Ave)",
    title: "Woodside Ave Community Fridge",
    slug: "woodside-ave",
    kind: "fridge",
    address: "77-02 Woodside Ave, Queens, NY 11373",
    area: "Elmhurst",
    borough: "Queens",
    lat: 40.7434,
    lon: -73.8878,
    org: "Woodside Ave Community Fridge",
    stocked: true,
  },
  {
    name: "Community Fridge – Astoria (Al-Hikmah Mosque)",
    title: "Al-Hikmah Mosque Community Fridge",
    slug: "al-hikmah",
    kind: "fridge",
    address: "48-01 31st Ave, Astoria, NY 11103",
    area: "Astoria",
    borough: "Queens",
    lat: 40.75837,
    lon: -73.91029,
    org: "Al-Hikmah Mosque",
    stocked: true,
  },
  {
    name: "Community Fridge – Steinway",
    title: "Steinway Community Fridge",
    slug: "steinway",
    kind: "fridge",
    address: "25-82 Steinway St, Astoria, NY 11103",
    area: "Astoria",
    borough: "Queens",
    lat: 40.7661,
    lon: -73.9136,
    org: "Steinway Community Fridge",
  },
  {
    name: "Community Fridge – Brighton Beach (ICNA Relief)",
    label: "Food Bank – Brighton Beach (ICNA Relief)",
    title: "ICNA Relief Food Bank",
    slug: "icna-brighton-beach",
    kind: "food bank",
    address: "281 Neptune Ave, Brooklyn, NY 11235",
    area: "Brighton Beach",
    borough: "Brooklyn",
    lat: 40.58136,
    lon: -73.96376,
    org: "ICNA Relief",
    stocked: true,
  },
  {
    name: "Rogers Avenue Community Fridge",
    title: "Rogers Avenue Community Fridge",
    slug: "rogers-ave",
    kind: "fridge",
    address: "830 Rogers Ave, Brooklyn, NY 11226",
    area: "Flatbush",
    borough: "Brooklyn",
    lat: 40.65028,
    lon: -73.95266,
    org: "Rogers Avenue Community Fridge",
    stocked: true,
  },
  {
    name: "MUNA Center of Jamaica, Masjid Ar-Rayyan",
    title: "MUNA Center of Jamaica, Masjid Ar-Rayyan",
    slug: "muna-jamaica",
    kind: "pantry",
    address: "196-43 Foothill Ave, Jamaica, NY 11423",
    area: "Jamaica",
    borough: "Queens",
    lat: 40.71881,
    lon: -73.76676,
    org: "MUNA Center of Jamaica",
  },
  {
    name: "Ar Rahman Pantry",
    title: "Ar Rahman Pantry",
    slug: "ar-rahman",
    kind: "pantry",
    address: "98-10 211th St, Queens Village, NY 11429",
    area: "Queens Village",
    borough: "Queens",
    lat: 40.71407,
    lon: -73.7493,
    org: "Masjid Ar-Rahman",
  },
  {
    name: "SPARŚA Greenpoint",
    title: "SPARŚA Greenpoint",
    slug: "sparsa",
    kind: "fridge",
    address: "1006 Manhattan Ave, Brooklyn, NY 11222",
    area: "Greenpoint",
    borough: "Brooklyn",
    lat: 40.7334,
    lon: -73.9547,
    org: "North Brooklyn Mutual Aid",
    stocked: true,
  },
  {
    name: "Greenpoint Library",
    title: "Greenpoint Library",
    slug: "greenpoint-library",
    kind: "fridge",
    address: "107 Norman Ave, Brooklyn, NY 11222",
    area: "Greenpoint",
    borough: "Brooklyn",
    lat: 40.72607,
    lon: -73.95071,
    org: "North Brooklyn Mutual Aid",
  },
  {
    name: "Cooper Park Community Center",
    title: "Cooper Park Community Center",
    slug: "cooper-park",
    kind: "fridge",
    address: "76 Kingsland Ave, Brooklyn, NY 11211",
    area: "East Williamsburg",
    borough: "Brooklyn",
    lat: 40.71831,
    lon: -73.94006,
    org: "North Brooklyn Mutual Aid",
  },
  {
    name: "Leonard Library",
    title: "Leonard Library",
    slug: "leonard-library",
    kind: "fridge",
    address: "81 Devoe St, Brooklyn, NY 11211",
    area: "Williamsburg",
    borough: "Brooklyn",
    lat: 40.71366,
    lon: -73.94795,
    org: "North Brooklyn Mutual Aid",
  },
];

/** The place a delivery's saved `site` name refers to. */
export function findDropoff(name: string | undefined): Dropoff | null {
  return DROPOFFS.find((d) => d.name === name) || null;
}
/** How to show a delivery's saved `site` name. */
export function siteLabel(name: string): string {
  return findDropoff(name)?.label || name;
}
