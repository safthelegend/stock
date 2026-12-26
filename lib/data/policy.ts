import type { Food } from "@/components/site/FoodSticker";

/* The policy page (/policy): the School Food Recovery Act, a law our students
   are still writing. Keep this to what's public: the idea, not who we're
   meeting about it. */

/** NYC Comptroller, FY25: of 1,675 buildings that serve school food, 1,396
    have a share table and 67 donated food to outside groups. */
export const GAP = { buildings: 1675, tables: 1396, donating: 67 };
export const GAP_SOURCE =
  "https://comptroller.nyc.gov/reports/review-of-schools-food-donation-and-composting-efforts/";
/** The state bill that would turn "may donate" into "must donate". */
export const STATE_BILL = "https://www.nysenate.gov/legislation/bills/2025/A8508";

export const TENETS: { food: Food; title: string; body: string }[] = [
  {
    food: "apple",
    title: "Schools donate what’s left.",
    body: "Sealed food nobody takes from the share table goes to a pantry or community fridge. That should be the rule, not a favor.",
  },
  {
    food: "banana",
    title: "Schools team up with neighbors.",
    body: "Each school partners with a food pantry, food bank or community fridge nearby, and has a backup for days when one is full.",
  },
  {
    food: "carrot",
    title: "Every student learns how.",
    body: "A short lesson in every school, every year, on what a share table is and what can go on it.",
  },
  {
    food: "milk",
    title: "Student teams get backed.",
    body: "Bags, ice packs and training from the city, with service hours and paid captains for the students doing the work.",
  },
  {
    food: "juice",
    title: "It stays safe.",
    body: "Sealed food and whole fruit only. Anything cold travels on ice and goes straight into a fridge.",
  },
  {
    food: "orange",
    title: "The city counts it.",
    body: "A public report each year on what every school building donated. Today the city doesn’t track how much food its schools waste.",
  },
];

export const LESSONS: { title: string; body: string }[] = [
  {
    title: "How a share table works",
    body: "Leave what you won’t eat. Take what you want. No questions asked.",
  },
  {
    title: "What can go on it",
    body: "Spotting sealed from opened, and why cold food has to stay cold.",
  },
  {
    title: "Why it matters",
    body: "Where wasted lunch ends up, and who in the neighborhood could have eaten it.",
  },
  {
    title: "Where it goes next",
    body: "Following one box from the cafeteria to a fridge, and how to join the team that carries it.",
  },
];

export const CAN_GO = [
  "Sealed snacks and packaged meals",
  "Whole, uncut fruit",
  "Unopened milk, kept on ice",
];
export const CANT_GO = [
  "Anything opened or bitten",
  "Loose food, like pancakes",
  "Cold food that got warm",
];

/** Where the law stands. The first one is where we are. */
export const STAGES = [
  "Write the draft",
  "Find a sponsor in the City Council",
  "Public hearing",
  "Council vote",
  "Law",
];
