import { EMBLEMS, type Emblem } from "@/lib/data/emblems";
import type { BoxAccessory } from "@/lib/stb/box";

/* The team page's people (team.html), crew by crew, in page order. Every
   count on /team (headline, crew badges, shelf tape) is derived from this
   list, so add or remove a person here and nothing else. A person's school
   must match an EMBLEMS `full` name (lib/data/emblems.ts) to get its logo
   stamp; otherwise the card shows the school's initials. */

export interface Person {
  name: string;
  /** shown under the name */
  role: string;
  school: string;
  /** "What they do", on the label under the card */
  about: string;
  /** an optional line of their own, under the role (old data-line) */
  line?: string;
}

export type CrewKey = "founder" | "exec" | "rep" | "ops" | "vol" | "mentor";

export interface Crew {
  key: CrewKey;
  /** the heading, and the name on the shelf's tape */
  title: string;
  /** the jump-link target (#founder, #executive-board, ...) */
  anchor: string;
  /** the heading's id */
  headingId: string;
  /** classes after "crew" on the section */
  className: string;
  /** a line under the heading */
  sub?: string;
  /** the count badge next to the heading (the founder has none) */
  badge: boolean;
  /** the tier's cardboard box, on the shelf and on the panel */
  box: { tone?: "green"; acc: BoxAccessory; flag?: string };
  people: Person[];
}

export const CREWS: Crew[] = [
  {
    key: "founder",
    title: "Founder",
    anchor: "founder",
    headingId: "founderHd",
    className: "crew-founder",
    badge: false,
    box: { acc: "tophat" },
    people: [
      {
        name: "Saif Iftikhar",
        role: "Founder",
        school: "Stuyvesant High School",
        about:
          "Sets the program’s direction, leads partnerships with schools, and oversees every team.",
      },
    ],
  },
  {
    key: "exec",
    title: "Executive Board",
    anchor: "executive-board",
    headingId: "execHd",
    className: "crew-exec",
    badge: true,
    box: { tone: "green", acc: "bowtie" },
    people: [
      {
        name: "Sajid Rahman",
        role: "Executive Board, Deputy Director",
        school: "Stuyvesant High School",
        about: "Helps run the whole program day to day and keeps every team moving together.",
      },
      {
        name: "Haseeb Chaudhry",
        role: "Executive Board Member, Outreach",
        school: "Stuyvesant High School",
        about: "Reaches out to new schools and partners, and handles first contact and follow-ups.",
      },
      {
        name: "David Bujac",
        role: "Executive Board Member, Community & Expansion",
        school: "Brooklyn Technical High School",
        about: "Builds ties with neighborhoods and fridges, and brings the program to new schools.",
      },
      {
        name: "Zarif Abdin",
        role: "Executive Board Member, Policy & Advocacy",
        school: "Brooklyn Technical High School",
        about:
          "Follows food policy like SNAP and school food rules, and speaks up for the program.",
      },
      {
        name: "Sonam Tsephel",
        role: "Executive Board Member, Engineering",
        school: "Stuyvesant High School",
        about:
          "Builds the box temperature loggers and the tech behind the website and delivery log.",
      },
      {
        name: "Cesar Julian",
        role: "Executive Board Member, Public Health & Safety",
        school: "Midwood High School",
        about: "Sets our food handling rules and makes sure every pickup stays cold and safe.",
      },
      {
        name: "Mueez Manzoor",
        role: "Executive Board Member, Engineering",
        school: "Midwood High School",
        about:
          "Builds the box temperature loggers and the tech behind the website and delivery log.",
      },
      {
        name: "Bilal Baig",
        role: "Executive Board Member, Logistics",
        school: "James Madison High School",
        about:
          "Plans pickup schedules and routes, and coordinates volunteers between schools and fridges.",
      },
    ],
  },
  {
    key: "rep",
    title: "Representatives",
    anchor: "representatives",
    headingId: "repsHd",
    className: "crew-rep",
    badge: true,
    sub: "Lead Stock The Block at their own schools.",
    box: { acc: "flag", flag: "#E8871E" },
    people: [
      {
        name: "Ayeman Kasif",
        role: "Representative",
        school: "Stuyvesant High School",
        about:
          "Leads Stock The Block at their school: runs the school’s chapter, oversees its site operators, recruits volunteers, and serves as the main point of contact between the school and the executive board.",
      },
      {
        name: "Muntasir Mushran",
        role: "Representative",
        school: "Benjamin N. Cardozo High School",
        about:
          "Leads Stock The Block at their school: runs the school’s chapter, oversees its site operators, recruits volunteers, and serves as the main point of contact between the school and the executive board.",
      },
      {
        name: "Isaiah Diaz",
        role: "Research Representative",
        school: "Midwood High School",
        about:
          "Leads Stock The Block at their school: runs the school’s chapter, oversees its site operators, recruits volunteers, and serves as the main point of contact between the school and the executive board. Also leads research on school food waste and recovery to support the program’s data and outreach.",
      },
      {
        name: "Feruz Mamatov",
        role: "Representative, Grants & Scholarships",
        school: "Midwood High School",
        about:
          "Leads Stock The Block at their school: runs the school’s chapter, oversees its site operators, recruits volunteers, and serves as the main point of contact between the school and the executive board. Also researches grant and scholarship opportunities for the program and its members, and helps prepare applications with the executive board.",
      },
      {
        name: "Reuben Rai",
        role: "Representative",
        school: "Brooklyn Technical High School",
        about:
          "Leads Stock The Block at their school: runs the school’s chapter, oversees its site operators, recruits volunteers, and serves as the main point of contact between the school and the executive board.",
      },
      {
        name: "Towrat Uddin",
        role: "Representative, Engineering",
        school: "Midwood High School",
        about:
          "Leads Stock The Block at their school: runs the school’s chapter, oversees its site operators, recruits volunteers, and serves as the main point of contact between the school and the executive board.",
      },
      {
        name: "Nafees Hye",
        role: "Representative",
        school: "New Hyde Park Memorial High School",
        about:
          "Leads Stock The Block at their school: runs the school’s chapter, oversees its site operators, recruits volunteers, and serves as the main point of contact between the school and the executive board.",
      },
      {
        name: "Rohit Dey",
        role: "Representative",
        school: "Aviation High School",
        about:
          "Leads Stock The Block at their school: runs the school’s chapter, oversees its site operators, recruits volunteers, and serves as the main point of contact between the school and the executive board.",
      },
      {
        name: "Anhar Ahmed",
        role: "Representative",
        school: "William Cullen Bryant High School",
        about:
          "Leads Stock The Block at their school: runs the school’s chapter, oversees its site operators, recruits volunteers, and serves as the main point of contact between the school and the executive board.",
      },
      {
        name: "Yuvaan Tandon",
        role: "Representative",
        school: "Whitney High School",
        about:
          "Leads Stock The Block at their school: runs the school’s chapter, oversees its site operators, recruits volunteers, and serves as the main point of contact between the school and the executive board.",
      },
      {
        name: "Wahi Raza",
        role: "Representative, Policy",
        school: "Bayside High School",
        about:
          "Leads Stock The Block at their school: runs the school’s chapter, oversees its site operators, recruits volunteers, and serves as the main point of contact between the school and the executive board.",
      },
      {
        name: "Justin Pineda",
        role: "Representative",
        school: "High School for Construction Trades, Engineering and Architecture",
        about:
          "Leads Stock The Block at their school: runs the school’s chapter, oversees its site operators, recruits volunteers, and serves as the main point of contact between the school and the executive board.",
      },
      {
        name: "Iris Cai",
        role: "Representative",
        school: "John Adams High School",
        about:
          "Leads Stock The Block at their school: runs the school’s chapter, oversees its site operators, recruits volunteers, and serves as the main point of contact between the school and the executive board.",
      },
      {
        name: "Elizabeth Samuels",
        role: "Representative",
        school: "John Adams High School",
        about:
          "Leads Stock The Block at their school: runs the school’s chapter, oversees its site operators, recruits volunteers, and serves as the main point of contact between the school and the executive board.",
      },
    ],
  },
  {
    key: "ops",
    title: "Site Operators",
    anchor: "site-operators",
    headingId: "opsHd",
    className: "crew-ops",
    badge: true,
    box: { tone: "green", acc: "hardhat" },
    people: [
      {
        name: "Kamronbek Nizamidinov",
        role: "Manhattan Dispatch Operator",
        school: "Stuyvesant High School",
        about: "Plans the Manhattan pickup routes and assigns runs from Stuy to partner pantries.",
      },
      {
        name: "Samiul Alam",
        role: "Manhattan Dispatch Operator",
        school: "Stuyvesant High School",
        about: "Plans the Manhattan pickup routes and assigns runs from Stuy to partner pantries.",
      },
      {
        name: "Aditya Roy",
        role: "Tech Operator",
        school: "Stuyvesant High School",
        about: "Maintains the temperature loggers and keeps Track the Box running on the ground.",
      },
      {
        name: "Tanvir Hoque",
        role: "Partnerships Operator",
        school: "Stuyvesant High School",
        about:
          "Manages day-to-day contact with partner pantries, confirms drop-off times, and gets manifests signed at handoff.",
      },
      {
        name: "Radwan Rumi",
        role: "Records & Data Coordinator",
        school: "Stuyvesant High School",
        about: "Keeps pickup logs, manifests, and temperature records organized and auditable.",
      },
    ],
  },
  {
    key: "vol",
    title: "Volunteers",
    anchor: "volunteers",
    headingId: "volHd",
    className: "crew-ops crew-vol",
    badge: true,
    box: { acc: "beanie" },
    people: [
      {
        name: "Arefin Dhrubo",
        role: "Volunteer",
        school: "Stuyvesant High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Norayz Sohail",
        role: "Volunteer",
        school: "Stuyvesant High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Ahmet Sarisein",
        role: "Volunteer",
        school: "Stuyvesant High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Hamza Sattar",
        role: "Volunteer",
        school: "Stuyvesant High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Mohamed Arnob",
        role: "Volunteer",
        school: "Stuyvesant High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Josh Twae",
        role: "Volunteer",
        school: "Stuyvesant High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Muhammad Haad",
        role: "Volunteer",
        school: "Stuyvesant High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Mohammad Nuban",
        role: "Volunteer",
        school: "Stuyvesant High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Mohamed Tariq",
        role: "Volunteer",
        school: "Midwood High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Mohamad Riaz",
        role: "Volunteer",
        school: "Brooklyn Technical High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Taseen Khan",
        role: "Volunteer",
        school: "Stuyvesant High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "David Arroliga",
        role: "Volunteer",
        school: "Rachel Carson High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Rayan Hoque",
        role: "Volunteer",
        school: "Stuyvesant High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Dipam Das",
        role: "Volunteer",
        school: "James Madison High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Richard Yevdev",
        role: "Volunteer",
        school: "Stuyvesant High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "August Paris",
        role: "Volunteer",
        school: "Brooklyn Technical High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Zabir Choudhury",
        role: "Volunteer",
        school: "Benjamin N. Cardozo High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Shafeen Basher",
        role: "Volunteer",
        school: "Stuyvesant High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Takla Tsering",
        role: "Volunteer",
        school: "Midwood High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Jeremiah Rosario",
        role: "Volunteer",
        school: "Midwood High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Barack Hossain",
        role: "Volunteer",
        school: "Bronx High School of Science",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Arham Chaudhry",
        role: "Volunteer",
        school: "The Brooklyn Latin School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Jaami Patwary",
        role: "Volunteer",
        school: "Rachel Carson High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Abiyan Alam",
        role: "Volunteer",
        school: "Stuyvesant High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Mahadi Alam",
        role: "Volunteer",
        school: "Stuyvesant High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Nith Yamasinghe",
        role: "Volunteer",
        school: "Stuyvesant High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Andy Liu",
        role: "Volunteer",
        school: "Stuyvesant High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Jarif Saad",
        role: "Volunteer",
        school: "Academy of Hospitality and Tourism at Erasmus",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Liqi Chen",
        role: "Volunteer",
        school: "Midwood High School",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Ansel Lu",
        role: "Volunteer",
        school: "Queens High School for the Sciences at York College",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
      {
        name: "Jayson Rakowicz",
        role: "Volunteer",
        school: "Scholars’ Academy",
        about: "Helps with food collection, packing, and pickup runs at their school.",
      },
    ],
  },
  {
    key: "mentor",
    title: "Mentors",
    anchor: "mentors",
    headingId: "mentorsHd",
    className: "crew-mentor",
    badge: true,
    box: { tone: "green", acc: "glasses" },
    people: [
      {
        name: "Savlatbek Narzilloev",
        role: "CUNY Expansion Lead",
        school: "Queens College",
        about: "Leads the program’s expansion to CUNY campuses.",
      },
      {
        name: "Jaedon Yassin",
        role: "Mentor",
        school: "Baruch College",
        about: "Advises the student team and supports sites across the program.",
      },
      {
        name: "Ali Chaudhry",
        role: "Mentor",
        school: "Princeton University",
        about: "Advises the student team and supports sites across the program.",
      },
    ],
  },
];

/** Everyone, in page order. */
export const PEOPLE: Person[] = CREWS.flatMap((c) => c.people);

/** The distinct schools, in the order they first appear on the page. */
export const SCHOOLS: string[] = Array.from(new Set(PEOPLE.map((p) => p.school)));

/* Card avatars: one box tint per school, in the order the schools first
   appear. Not every box is kraft: the logo's green leads (the first school
   on the page gets it), then kraft and the brand's other colours. */
const TINTS: { tint: string; ink?: string }[] = [
  { tint: "#ECF3E1", ink: "#3B592A" },
  { tint: "#EED7B2" },
  { tint: "#D3E6BE", ink: "#2E5A22" },
  { tint: "#F6D2A8" },
  { tint: "#FAEED6", ink: "#3B592A" },
  { tint: "#D5E8F3", ink: "#1C3B52" },
  { tint: "#E2C08E" },
  { tint: "#C8E0B2", ink: "#2E5A22" },
  { tint: "#F3D7D0" },
];

export function schoolTint(school: string): { tint: string; ink?: string } {
  const i = SCHOOLS.indexOf(school);
  return TINTS[(i < 0 ? 0 : i) % TINTS.length];
}

/** "1 person" / "8 people" */
export function peopleLabel(n: number): string {
  return n + (n === 1 ? " person" : " people");
}

/* School stamps: the same one-colour logos as the "Built by students from"
   strip (EMBLEMS, matched on the full name). The Springs School uses the
   Wellspring Schools logo. A school with no logo gets its initials. */
const LOGOS: Record<string, Emblem> = {};
for (const e of EMBLEMS) if (e.logo) LOGOS[e.full] = e;
if (LOGOS["NYCMC Wellspring Schools"])
  LOGOS["The Springs School"] = LOGOS["NYCMC Wellspring Schools"];

export type SchoolStamp = { kind: "logo"; emblem: Emblem } | { kind: "initials"; text: string };

export function schoolStamp(school: string): SchoolStamp {
  const e = LOGOS[school];
  if (e) return { kind: "logo", emblem: e };
  const text = school
    .split(/\s+/)
    .filter((w) => /^[A-Z]/.test(w) && !/^(High|School|The)$/.test(w) && !/^[A-Z]\.$/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  return { kind: "initials", text };
}
