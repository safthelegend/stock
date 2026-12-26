import { Fragment } from "react";
import CardboardBox from "./CardboardBox";
import FoodSticker from "./FoodSticker";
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
  peek = true,
  variant = "site",
}: {
  current?: NavKey;
  peek?: boolean;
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
      {peek && (
        <>
          <span className="foot-foods" aria-hidden="true">
            <FoodSticker food="banana" />
            <FoodSticker food="apple" />
            <FoodSticker food="milk" />
            <FoodSticker food="orange" />
          </span>
          <CardboardBox as="span" className="foot-peek" tone="green" aria-hidden="true" />
        </>
      )}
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
