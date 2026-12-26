import NavShell, { MemberLabel } from "./NavShell";
import SiteLink from "./SiteLink";
import { ThemeStatus } from "./ThemeToggle";

export type NavKey =
  | "home"
  | "fridges"
  | "tracking"
  | "why"
  | "log"
  | "team"
  | "partners"
  | "machine-learning"
  | "work-with-us"
  | "members"
  | "getting-started"
  | "privacy"
  | "policy"
  | "roles";

/* The main pages and Sign in. The rest are linked from the footer. */
const NAV_LINKS: { key: NavKey; href: string; label: string; className?: string }[] = [
  { key: "fridges", href: "/fridges", label: "Find a Fridge" },
  { key: "log", href: "/log", label: "Deliveries" },
  { key: "tracking", href: "/tracking", label: "Tracking" },
  { key: "team", href: "/team", label: "Team" },
  { key: "partners", href: "/partners", label: "Partners" },
  { key: "policy", href: "/policy", label: "Policy" },
  { key: "why", href: "/why", label: "About" },
  { key: "work-with-us", href: "/work-with-us", label: "Work With Us", className: "cta" },
];

const MARK = (
  <img
    src="/assets/stocky-mark.svg?v=1"
    width={828}
    height={675}
    alt=""
    style={{ display: "block", flex: "none", width: "32px", height: "auto" }}
  />
);

export default function Nav({
  current,
  variant = "site",
}: {
  current?: NavKey;
  variant?: "site" | "portal";
}) {
  if (variant === "portal") {
    return (
      <>
        <NavShell
          portal
          brand={
            <SiteLink href="/" className="brand">
              {MARK} Stock The Block
            </SiteLink>
          }
          links={[
            <SiteLink key="pub" href="/">
              Public site
            </SiteLink>,
          ]}
        />
        <ThemeStatus />
      </>
    );
  }
  const links = NAV_LINKS.map((l) => (
    <SiteLink
      key={l.key}
      href={l.href}
      className={l.className}
      aria-current={current === l.key ? "page" : undefined}
    >
      {l.label}
    </SiteLink>
  ));
  links.push(
    <SiteLink
      key="login"
      href="/members"
      className="login"
      aria-current={current === "members" ? "page" : undefined}
    >
      <MemberLabel />
    </SiteLink>,
  );
  return (
    <>
      <NavShell
        brand={
          <SiteLink
            href="/#top"
            className="brand"
            aria-current={current === "home" ? "page" : undefined}
          >
            {MARK} Stock The Block
          </SiteLink>
        }
        links={links}
      />
      <ThemeStatus />
    </>
  );
}
