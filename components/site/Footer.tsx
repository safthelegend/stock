/* ============================================================================
   The site footer (footer.site-foot), as on the old pages.
     <Footer current="team" />        aria-current on that page's link
     <Footer current="privacy" />     (privacy's link is in the legal row)
     <Footer peek={false} />          no green box peeking over the edge
                                      (machine-learning, privacy, roles had none)
     <Footer variant="portal" />      the member portal's footer.p-foot
   The peek box needs the "cardboard" sheet.
   ============================================================================ */
import { Fragment } from "react";
import SiteLink from "./SiteLink";
import CardboardBox from "./CardboardBox";
import type { NavKey } from "./Nav";

const FOOT_LINKS: { key: NavKey; href: string; label: string }[] = [
  { key: "tracking", href: "/tracking", label: "Tracking" },
  { key: "log", href: "/log", label: "Deliveries" },
  { key: "why", href: "/why", label: "Our Why?" },
  { key: "team", href: "/team", label: "Team" },
  { key: "partners", href: "/partners", label: "Partners & Press" },
  { key: "getting-started", href: "/getting-started", label: "Getting Started" },
  { key: "machine-learning", href: "/machine-learning", label: "Machine Learning" },
];

export default function Footer({ current, peek = true, variant = "site" }: { current?: NavKey; peek?: boolean; variant?: "site" | "portal" }) {
  if (variant === "portal") {
    return (
      <footer className="p-foot">
        <div className="wrap">
          <span>© Stock The Block</span>{" "}
          <SiteLink href="/log">Public delivery log</SiteLink>{" "}
          <SiteLink href="/privacy">Privacy Policy</SiteLink>
        </div>
      </footer>
    );
  }
  const cur = (k: NavKey) => (current === k ? "page" : undefined);
  return (
    <footer className="site-foot">
      {peek && <CardboardBox as="span" className="foot-peek" tone="green" aria-hidden="true" />}
      <div className="wrap">
        <div className="foot-main">
          <SiteLink className="foot-brand" href="/">
            <img src="/assets/stocky-mark.svg?v=1" width={828} height={675} alt="" />{" "}
            <span><span className="foot-name">Stock The Block</span>{" "}
              <span className="foot-tag">Student-run food recovery across NYC &amp; Long Island.</span></span>
          </SiteLink>
          <nav className="foot-links" aria-label="More pages">
            {FOOT_LINKS.map((l) => (
              <Fragment key={l.key}>
                <SiteLink href={l.href} aria-current={cur(l.key)}>{l.label}</SiteLink>{" "}
              </Fragment>
            ))}
          </nav>
        </div>
        <div className="foot-base">
          <p>© 2026 Stock The Block. No analytics, ads or tracking cookies.</p>
          <nav className="foot-legal" aria-label="Sources and privacy">
            <SiteLink href="/why#sources">Sources</SiteLink>{" "}
            <SiteLink href="/privacy" aria-current={cur("privacy")}>Privacy</SiteLink>
          </nav>
        </div>
      </div>
    </footer>
  );
}
