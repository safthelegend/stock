/* Content of the Our Why page (/why): the numbered sources shown in the
   Sources popup, and the "limits" grid. */

import { DELIVERING_COUNT, numberWord } from "./sites";

export interface WhySource {
  /** footnote number: the entry's id is "src-<n>" */
  n: number;
  text: string;
  /** optional link appended after the text */
  link?: { href: string; label: string };
}

export const WHY_SOURCES: WhySource[] = [
  {
    n: 1,
    text: 'Congressional Research Service, "Supplemental Nutrition Assistance Program (SNAP) and Related Nutrition Programs in P.L. 119-21,"',
    link: {
      href: "https://www.congress.gov/crs-product/R48552",
      label: "congress.gov/crs-product/R48552",
    },
  },
  {
    n: 2,
    text: 'Commonwealth Fund, "How Medicaid, SNAP Cutbacks Would Trigger Job Losses Across States," June 2025',
  },
  {
    n: 3,
    text: 'Pew Charitable Trusts, "As SNAP Changes Shift Food Assistance Costs, States Face New Choices," January 2026',
  },
  {
    n: 4,
    text: 'Center on Budget and Policy Priorities, "States\' First-Ever Bill for SNAP Benefits Could Cost Billions," June 2026',
  },
  { n: 5, text: "One Big Beautiful Bill Act (P.L. 119-21), signed July 4, 2025" },
  {
    n: 6,
    text: 'Center on Budget and Policy Priorities, "SNAP Tracker: People Are Losing Food Assistance as the Harmful 2025 Republican Reconciliation Law Is Implemented," cbpp.org',
  },
  { n: 7, text: "Center on Budget and Policy Priorities, cited in AZFamily reporting, June 2026" },
  { n: 8, text: 'CBPP, USDA data. "4.5 million" figure, national SNAP enrollment change' },
  { n: 9, text: 'NY OTDA. "March 1, 2026" ABAWD work requirement effective date' },
  { n: 10, text: 'Federal Register. "October 1, 2026" SNAP administrative cost-share change' },
  { n: 11, text: "NYC Health Code § 81.10, DOHMH. Time as a public health control" },
];

export interface WhyLimit {
  label: string;
  body: string;
}

export const WHY_LIMITS: WhyLimit[] = [
  {
    label: "What we actually do",
    body: "Schools throw away good food while people nearby go hungry. We walk sealed, unopened food from a school to a food bank in the same borough, the same afternoon. We stay inside one borough on purpose; we do not cross the city.",
  },
  {
    label: "What it changes",
    body: "Less food in the school’s trash, more food at the food bank that week, and a public record a school can point to when someone asks where its leftovers went.",
  },
  {
    label: "What it can’t fix",
    body: "Income, SNAP benefits, rent, wages, or any of the reasons people go hungry in the first place. A pound of rescued food is not a benefit given back, and pretending it is makes a real cut sound smaller than it is.",
  },
  {
    label: "What has to go right",
    body: `Many more schools than the ${numberWord(DELIVERING_COUNT)} delivering now. Routes that keep running after students graduate. Food banks that can take fresh food the same day.`,
  },
  {
    label: "How you’d know it isn’t working",
    body: "Pounds going up while food banks say nothing has changed. Boxes arriving too warm. Gaps in the log, or more corrections than clean entries. A borough that never finds a food bank partner but stays on the map anyway. We publish the log so anyone, not just us, can check.",
  },
];

/** The torn-paper SVG filters: id, turbulence frequency, seed, displacement scale, filter box. */
export const TORN_FILTERS: {
  id: string;
  freq: string;
  seed: string;
  scale: number;
  box: [string, string, string, string];
}[] = [
  { id: "torn-a", freq: "0.024", seed: "7", scale: 8, box: ["-8%", "-24%", "116%", "148%"] },
  { id: "torn-b", freq: "0.031", seed: "23", scale: 8, box: ["-8%", "-24%", "116%", "148%"] },
  { id: "torn-c", freq: "0.038", seed: "41", scale: 7, box: ["-8%", "-24%", "116%", "148%"] },
  { id: "torn-d", freq: "0.044", seed: "67", scale: 7, box: ["-8%", "-24%", "116%", "148%"] },
  { id: "torn-e", freq: "0.05", seed: "89", scale: 6, box: ["-14%", "-38%", "128%", "176%"] },
  { id: "torn-g", freq: "0.027", seed: "71", scale: 8, box: ["-6%", "-18%", "112%", "140%"] },
];
