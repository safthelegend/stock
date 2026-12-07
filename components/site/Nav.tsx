/* ============================================================================
   The top bar (nav.bar#nav) + the theme live region, exactly as the pages
   had it. Server component; the interactive parts are in NavShell.
     <Nav current="team" />          public pages (aria-current on that link)
     <Nav current="home" />          the home page (aria-current on the brand)
     <Nav variant="portal" />        the member portal's short bar (always .on:
                                     brand, "Public site", theme switch)
   Links go through <SiteLink> for client-side page navigation.
   ============================================================================ */
import SiteLink from "./SiteLink";
import NavShell, { MemberLabel } from "./NavShell";
import { ThemeStatus } from "./ThemeToggle";

export type NavKey =
  | "home" | "tracking" | "why" | "log" | "team" | "partners" | "machine-learning"
  | "work-with-us" | "members" | "getting-started" | "privacy" | "roles";

export const NAV_LINKS: { key: NavKey; href: string; label: string; className?: string }[] = [
  { key: "tracking", href: "/tracking", label: "Tracking" },
  { key: "why", href: "/why", label: "Our Why" },
  { key: "log", href: "/log", label: "Deliveries" },
  { key: "team", href: "/team", label: "Team" },
  { key: "partners", href: "/partners", label: "Partners" },
  { key: "machine-learning", href: "/machine-learning", label: "Machine Learning" },
  { key: "work-with-us", href: "/work-with-us", label: "Work With Us", className: "cta" },
];

const MARK = (
  <img src="/assets/stocky-mark.svg?v=1" width={828} height={675} alt=""
    style={{ display: "block", flex: "none", width: "32px", height: "auto" }} />
);

export default function Nav({ current, variant = "site" }: { current?: NavKey; variant?: "site" | "portal" }) {
  if (variant === "portal") {
    return (
      <>
        <NavShell portal
          brand={<SiteLink href="/" className="brand">{MARK} Stock The Block</SiteLink>}
          links={[<SiteLink key="pub" href="/">Public site</SiteLink>]} />
        <ThemeStatus />
      </>
    );
  }
  const links = NAV_LINKS.map((l) => (
    <SiteLink key={l.key} href={l.href} className={l.className} aria-current={current === l.key ? "page" : undefined}>{l.label}</SiteLink>
  ));
  links.push(
    <SiteLink key="login" href="/members" className="login" aria-current={current === "members" ? "page" : undefined}>
      <MemberLabel />
    </SiteLink>,
  );
  return (
    <>
      <NavShell
        brand={<SiteLink href="/#top" className="brand" aria-current={current === "home" ? "page" : undefined}>{MARK} Stock The Block</SiteLink>}
        links={links} />
      <ThemeStatus />
    </>
  );
}
