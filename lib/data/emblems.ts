export interface Emblem {
  /** short name shown under the mark */
  name: string;
  /** full name (title tooltip; team cards match on it) */
  full: string;
  /** absolute URL of the mask image, or "" for none yet */
  logo: string;
  /** a wide logo gets more room */
  wide?: boolean;
  /** not in the "Built by students from" strip; its logo is still used on the
      team cards and the Partners page */
  offStrip?: boolean;
}

/** In the order the strip shows them. */
export const EMBLEMS: Emblem[] = [
  {
    name: "Princeton University",
    full: "Princeton University",
    logo: "/assets/schools/mask/princeton.png",
  },
  {
    name: "CUNY Baruch College",
    full: "Baruch College",
    logo: "/assets/schools/mask/baruch-college.png",
    wide: true,
  },
  {
    name: "CUNY Queens College",
    full: "Queens College",
    logo: "/assets/schools/mask/queens-college.png",
  },
  {
    name: "Stuyvesant High School",
    full: "Stuyvesant High School",
    logo: "/assets/schools/Stuyvesant.svg",
  },
  {
    name: "Bronx High School of Science",
    full: "Bronx High School of Science",
    logo: "/assets/schools/mask/bronx-science.png",
  },
  {
    name: "Brooklyn Technical High School",
    full: "Brooklyn Technical High School",
    logo: "/assets/schools/mask/brooklyn-tech.png",
  },
  {
    name: "Midwood High School",
    full: "Midwood High School",
    logo: "/assets/schools/mask/midwood.png",
  },
  {
    name: "James Madison High School",
    full: "James Madison High School",
    logo: "/assets/schools/mask/james-madison.png",
  },
  {
    name: "Aviation High School",
    full: "Aviation High School",
    logo: "/assets/schools/mask/aviation.png",
    wide: true,
  },
  {
    name: "New Hyde Park Memorial High School",
    full: "New Hyde Park Memorial High School",
    logo: "/assets/schools/mask/new-hyde-park.png",
  },
  {
    name: "William Cullen Bryant High School",
    full: "William Cullen Bryant High School",
    logo: "/assets/schools/mask/william-cullen-bryant.png",
  },
  {
    name: "Benjamin Cardozo High School",
    full: "Benjamin N. Cardozo High School",
    logo: "/assets/schools/mask/cardozo.png",
  },
  {
    name: "The Brooklyn Latin School",
    full: "The Brooklyn Latin School",
    logo: "/assets/schools/mask/brooklyn-latin.png",
  },
  {
    name: "Bayside High School",
    full: "Bayside High School",
    logo: "/assets/schools/mask/bayside.png",
  },
  {
    name: "Whitney High School",
    full: "Whitney High School",
    logo: "/assets/schools/mask/whitney.png",
  },
  {
    name: "John Adams High School",
    full: "John Adams High School",
    logo: "/assets/schools/mask/john-adams.png",
  },
  {
    name: "HS for Construction Trades, Engineering and Architecture",
    full: "High School for Construction Trades, Engineering and Architecture",
    logo: "/assets/schools/mask/ctea.png",
  },
  {
    name: "Academy of Hospitality and Tourism",
    full: "Academy of Hospitality and Tourism at Erasmus",
    logo: "/assets/schools/mask/aoht.png",
  },
  {
    name: "Queens High School for the Sciences",
    full: "Queens High School for the Sciences at York College",
    logo: "/assets/schools/mask/qhss.png",
  },
  {
    name: "Scholars’ Academy",
    full: "Scholars’ Academy",
    logo: "/assets/schools/mask/scholars-academy.png",
  },
  {
    name: "Wellspring Schools",
    full: "NYCMC Wellspring Schools",
    logo: "/assets/schools/mask/wellsprings-school.png",
    wide: true,
  },
  {
    name: "Rachel Carson High School",
    full: "Rachel Carson High School",
    logo: "/assets/schools/mask/rachel-carson.png",
    offStrip: true,
  },
];

/** The CSS value for --logo (the mask image), e.g. style={{ "--logo": logoVar(e) }}. */
export function logoVar(e: Pick<Emblem, "logo">): string {
  return 'url("' + e.logo + '")';
}
