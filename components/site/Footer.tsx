import { Fragment } from "react";
import type { NavKey } from "./Nav";
import SiteLink from "./SiteLink";

const FOOT_LINKS: { key: NavKey; href: string; label: string }[] = [
  { key: "fridges", href: "/fridges", label: "Find a Fridge" },
  { key: "tracking", href: "/tracking", label: "Tracking" },
  { key: "log", href: "/log", label: "Deliveries" },
  { key: "why", href: "/why", label: "About" },
  { key: "work-with-us", href: "/work-with-us", label: "Work With Us" },
  { key: "team", href: "/team", label: "Team" },
  { key: "roles", href: "/roles", label: "Team Roles" },
  { key: "partners", href: "/partners", label: "Partners & Press" },
  { key: "policy", href: "/policy", label: "Policy" },
  { key: "getting-started", href: "/getting-started", label: "Getting Started" },
  { key: "machine-learning", href: "/machine-learning", label: "Machine Learning" },
];

export default function Footer({
  current,
  variant = "site",
}: {
  current?: NavKey;
  variant?: "site" | "portal";
}) {
  if (variant === "portal") {
    return (
      <footer className="p-foot">
        <div className="wrap">
          <span>© Stock The Block</span> <SiteLink href="/log">Public delivery log</SiteLink>{" "}
          <SiteLink href="/privacy">Privacy Policy</SiteLink>
        </div>
      </footer>
    );
  }
  const cur = (k: NavKey) => (current === k ? "page" : undefined);
  return (
    <footer className="site-foot">
      {/* the box's bottom flaps, meeting in the middle */}
      <span className="foot-flaps" aria-hidden="true" />
      <div className="wrap">
        <div className="foot-main">
          <SiteLink className="foot-brand" href="/">
            <img src="/assets/stocky-mark.svg?v=1" width={828} height={675} alt="" />{" "}
            <span>
              <span className="foot-name">Stock The Block</span>{" "}
              <span className="foot-tag">
                Student-run food recovery across NYC, California, and Long Island.
              </span>
            </span>
          </SiteLink>
          <nav className="foot-links" aria-label="More pages">
            {FOOT_LINKS.map((l) => (
              <Fragment key={l.key}>
                <SiteLink href={l.href} aria-current={cur(l.key)}>
                  {l.label}
                </SiteLink>{" "}
              </Fragment>
            ))}
          </nav>
        </div>
        <p className="foot-marks" aria-hidden="true">
          <span>
            <svg viewBox="0 0 48 48">
              <path d="M15 34V12M8 19l7-8 7 8M33 34V12M26 19l7-8 7 8M6 42h36" />
            </svg>
            This side up
          </span>
          <span>
            <svg viewBox="0 0 48 48">
              <path d="M24 5v38M8 14l32 20M40 14 8 34M18 8l6 6 6-6M18 40l6-6 6 6" />
            </svg>
            Keep cold
          </span>
          <span>
            <svg viewBox="0 0 48 48">
              <path d="M24 41C10 31 5 24 5 17c0-6 4-10 9.5-10 4 0 7.5 2.500 9.5 6 2-3.500 5.5-6 9.5-6C39 7 43 11 43 17c0 7-5 14-19 24Z" />
            </svg>
            Handle with care
          </span>
        </p>
        <div className="foot-base">
          <p>© 2026 Stock The Block. No analytics, ads or tracking cookies.</p>
          <nav className="foot-legal" aria-label="Sources and privacy">
            <SiteLink href="/why#sources">Sources</SiteLink>{" "}
            <SiteLink href="/privacy" aria-current={cur("privacy")}>
              Privacy
            </SiteLink>
          </nav>
        </div>
      </div>
    </footer>
  );
}
