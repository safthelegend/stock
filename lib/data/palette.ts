/* The command palette's index (Cmd/Ctrl+K): the union of what the old pages
   listed. Hrefs are clean routes. A page passes its own section entries as
   `extra` to <SiteEffects palette={...}> or <CommandPalette extra={...}>;
   they are listed after these. Same-page sections use "#id". */
export interface PaletteItem {
  kind: "page" | "section" | "template" | "tool";
  label: string;
  /** "/team", "/#how", "#sequence"; or use run */
  href?: string;
  run?: () => void;
  keywords?: string;
}

export const DEFAULT_PALETTE: PaletteItem[] = [
  { kind: "page", label: "Home", href: "/#top" },
  {
    kind: "page",
    label: "Find a fridge",
    href: "/fridges",
    keywords:
      "community fridge fridges free food near me map last stocked location directions hungry need food pantry open hours",
  },
  {
    kind: "page",
    label: "How we track every box",
    href: "/tracking",
    keywords:
      "tracker manifest delivery log track the box sealed box tracking collect pack walk post steps process box id",
  },
  {
    kind: "page",
    label: "Delivery log",
    href: "/log",
    keywords: "tracker manifest delivery log deliveries weight status record",
  },
  {
    kind: "page",
    label: "School Food Recovery Act",
    href: "/policy",
    keywords: "policy law bill legislation city council curriculum lessons share table donate",
  },
  {
    kind: "page",
    label: "Privacy Policy",
    href: "/privacy",
    keywords: "privacy data personal information cookies policy legal",
  },
  {
    kind: "page",
    label: "Why now",
    href: "/why",
    keywords: "snap cuts funding limits sources why now our why",
  },
  {
    kind: "page",
    label: "Our team",
    href: "/team",
    keywords:
      "meet the team founder executive board representatives site operators volunteers mentors students story schools roles",
  },
  {
    kind: "page",
    label: "Partners & Press",
    href: "/partners",
    keywords:
      "partner partners press news media schools fridges food banks organizations who we work with",
  },
  { kind: "page", label: "Team roles", href: "/roles" },
  {
    kind: "page",
    label: "Getting started",
    href: "/getting-started",
    keywords: "start begin school setup checklist starter kit",
  },
  {
    kind: "section",
    label: "Latest delivery",
    href: "/#latest",
    keywords: "impact newest delivery photo pounds",
  },
  {
    kind: "section",
    label: "How it works",
    href: "/#how",
    keywords: "our process steps collect pack deliver log",
  },
  {
    kind: "section",
    label: "Food safety: the ice pack",
    href: "/tracking#food-safety",
    keywords: "temperature cold chain ice pack logger",
  },
  {
    kind: "section",
    label: "Where we deliver: the map",
    href: "/#network",
    keywords: "map snap need boroughs districts",
  },
  {
    kind: "section",
    label: "Our why: the numbers",
    href: "/why#our-why",
    keywords: "school meals buildings donate slider impact sources comptroller",
  },
  {
    kind: "page",
    label: "Work with us",
    href: "/work-with-us",
    keywords: "contact signup form join volunteer school food bank fridge",
  },
  {
    kind: "template",
    label: "Logger firmware",
    href: "/getting-started#doc-build",
    keywords: "logger firmware probe calibration wiring",
  },
  {
    kind: "template",
    label: "Intake workflow",
    href: "/getting-started#doc-intake",
    keywords: "pantry receive confirm close out manifest line",
  },
  {
    kind: "tool",
    label: "Sources",
    href: "/why#sources",
    keywords: "citations footnotes references",
  },
];
