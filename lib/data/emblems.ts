/* School emblem carousel (site.js EMBLEMS). One entry per school our team
   comes from. To add one: put the file in public/assets/schools/, run
   `python3 tools/emblems.py` (writes a one-colour copy to
   public/assets/schools/mask/), then set `logo` to that copy's path. Every
   emblem is painted in the brand green; a school with no logo is left out. */
export interface Emblem {
  /** short name shown under the mark */
  name: string;
  /** full name (title tooltip; team cards match on it) */
  full: string;
  /** absolute URL of the mask image, or "" for none yet */
  logo: string;
  /** a wide logo gets more room */
  wide?: boolean;
}

export const EMBLEMS: Emblem[] = [
  { name: "CUNY Baruch College", full: "Baruch College", logo: "/assets/schools/mask/baruch-college.png", wide: true },
  { name: "CUNY Queens College", full: "Queens College", logo: "/assets/schools/mask/queens-college.png" },
  { name: "James Madison High School", full: "James Madison High School", logo: "/assets/schools/mask/james-madison.png" },
  { name: "Midwood High School", full: "Midwood High School", logo: "/assets/schools/mask/midwood.png" },
  { name: "Wellspring Schools", full: "NYCMC Wellspring Schools", logo: "/assets/schools/mask/wellsprings-school.png", wide: true },
  { name: "Rachel Carson High School", full: "Rachel Carson High School", logo: "/assets/schools/mask/rachel-carson.png" },
  { name: "Brooklyn Technical High School", full: "Brooklyn Technical High School", logo: "/assets/schools/mask/brooklyn-tech.png" },
  { name: "Benjamin Cardozo High School", full: "Benjamin N. Cardozo High School", logo: "/assets/schools/mask/cardozo.png" },
  { name: "Stuyvesant High School", full: "Stuyvesant High School", logo: "/assets/schools/Stuyvesant.svg" },
  { name: "Aviation High School", full: "Aviation High School", logo: "/assets/schools/mask/aviation.png", wide: true },
  { name: "William Cullen Bryant High School", full: "William Cullen Bryant High School", logo: "/assets/schools/mask/william-cullen-bryant.png" },
  { name: "Baccalaureate School for Global Education", full: "Baccalaureate School for Global Education", logo: "/assets/schools/mask/bsge.png" },
  { name: "Bronx High School of Science", full: "Bronx High School of Science", logo: "/assets/schools/mask/bronx-science.png" },
  { name: "New Hyde Park Memorial High School", full: "New Hyde Park Memorial High School", logo: "/assets/schools/mask/new-hyde-park.png" },
];

/** The CSS value for --logo (the mask image), e.g. style={{ "--logo": logoVar(e) }}. */
export function logoVar(e: Pick<Emblem, "logo">): string {
  return 'url("' + e.logo + '")';
}
