/* The roles on the Stock The Block team and what each is responsible for
   (/roles, roles.html). */
export interface Role {
  name: string;
  description: string;
}

export const ROLES: Role[] = [
  {
    name: "Founder",
    description:
      "Sets program direction, leads partnerships with schools and cafeteria staff, and oversees all teams.",
  },
  {
    name: "Mentor & CUNY Expansion Lead",
    description:
      "Advises the student team and oversees operations across sites, and leads expansion of the program to CUNY campuses.",
  },
  {
    name: "Logistics Lead",
    description:
      "Plans pickup schedules and routes, and coordinates student volunteers between partner schools and pantries.",
  },
  {
    name: "Finance Lead",
    description:
      "Builds and tracks the program budget, including hardware, coolers, and supplies, and leads grant applications and the search for a fiscal sponsor.",
  },
  {
    name: "Outreach Lead",
    description:
      "Manages relationships with partner pantries and new schools, handles first contact and follow-ups, and leads expansion to new neighborhoods.",
  },
  {
    name: "Engineering Co-Lead",
    description:
      "Builds and maintains the cold-chain temperature loggers and the Track the Box logging platform.",
  },
  {
    name: "Health & Safety Lead",
    description:
      "Maintains food handling standards and makes sure pickups follow cold-chain and safety protocol.",
  },
  {
    name: "Communications Lead",
    description: "Runs internal team updates, social media, and volunteer recruiting materials.",
  },
  {
    name: "Transport Lead",
    description:
      "Handles physical pickups and deliveries, prepares coolers and gel packs, and makes sure manifests are signed at drop-off. Reports to the Logistics Lead.",
  },
  {
    name: "Brooklyn Site Operator",
    description:
      "Runs day-to-day operations at the Brooklyn partner school, coordinating collection and handoff to the partner pantry, and serves as the site's point of contact.",
  },
  {
    name: "Collection Coordinator",
    description:
      "Collects sealed surplus food at school, sorts and packs items for transport, and logs each box in Track the Box.",
  },
];
