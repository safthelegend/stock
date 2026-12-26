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
    title: "Donating is required",
    body: "Every school has to send the sealed food nobody takes to a food pantry, food bank or community fridge.",
  },
  {
    food: "orange",
    title: "The city enforces it",
    body: "Every building has to report what it donated, every year. If a school skips the report or donates nothing, the city steps in.",
  },
  {
    food: "banana",
    title: "Every school has a partner",
    body: "Each school must sign up a pantry, food bank or community fridge nearby, plus a backup for days when one is full.",
  },
  {
    food: "carrot",
    title: "Every student learns how",
    body: "A short lesson in every school, every year, on what a share table is and what can go on it.",
  },
  {
    food: "milk",
    title: "Student teams get backed",
    body: "Bags, ice packs and training from the city, with service hours and paid captains for the students doing the work.",
  },
  {
    food: "juice",
    title: "It stays safe",
    body: "Sealed food and whole fruit only. Anything cold travels on ice and goes straight into a fridge.",
  },
];

/** How the rule gets enforced, in order. */
export const ENFORCE: { title: string; body: string }[] = [
  {
    title: "Every school reports",
    body: "Every school building weighs what it donates and sends the city the total.",
  },
  {
    title: "The city publishes it",
    body: "The city puts every building’s total online each year, so anyone can check their school.",
  },
  {
    title: "Schools catch up",
    body: "A school that isn’t donating gets a deadline to start, and help from the city to meet it.",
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
