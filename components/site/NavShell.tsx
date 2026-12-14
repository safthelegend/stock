"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
} from "react";
import ThemeToggle from "./ThemeToggle";

/* The interactive half of <Nav>: the "on" state after 100px of scroll, the
   phone menu (burger, Escape, outside click, closes at >= 701px), and the
   theme switch. Links are rendered on the server by <Nav> and passed in. */

export default function NavShell({
  brand,
  links,
  portal = false,
}: {
  brand: ReactNode;
  links: ReactElement[];
  portal?: boolean;
}) {
  const [on, setOn] = useState(portal);
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (portal) return;
    const sync = () => setOn(scrollY > 100);
    addEventListener("scroll", sync, { passive: true });
    return () => removeEventListener("scroll", sync);
  }, [portal]);

  useEffect(() => {
    if (portal || !open) return;
    const onDoc = (e: MouseEvent) => {
      if (nav.current && !nav.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener("click", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, portal]);

  useEffect(() => {
    if (portal) return;
    const mq = matchMedia("(min-width:701px)");
    const onMq = (m: MediaQueryListEvent) => {
      if (m.matches) setOpen(false);
    };
    mq.addEventListener("change", onMq);
    return () => mq.removeEventListener("change", onMq);
  }, [portal]);

  const spaced: ReactNode[] = [];
  links.forEach((l, i) => {
    spaced.push(l);
    spaced.push(" ");
    void i;
  });

  return (
    <nav ref={nav} className={"bar" + (on ? " on" : "") + (open ? " menu-open" : "")} id="nav">
      <div className="wrap">
        {brand}
        <div className="links">
          {spaced}
          <ThemeToggle />
          {!portal && (
            <button
              ref={btn}
              type="button"
              className="nav-burger"
              aria-controls="navMenu"
              aria-expanded={open}
              aria-label={open ? "Close menu" : "Menu"}
              onClick={() => setOpen((o) => !o)}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path className="nb-top" d="M4 7h16" />
                <path className="nb-mid" d="M4 12h16" />
                <path className="nb-bot" d="M4 17h16" />
              </svg>
            </button>
          )}
        </div>
      </div>
      {!portal && (
        <div
          className="nav-menu"
          id="navMenu"
          hidden={!open}
          onClick={(e) => {
            if ((e.target as Element).closest("a")) setOpen(false);
          }}
        >
          {links}
        </div>
      )}
    </nav>
  );
}

/** "Sign in", or "Visit Portal" for someone signed in as a member in this
    browser (localStorage stb-member === "1", set by the portal). */
function subscribeMemberHint(callback: () => void) {
  addEventListener("storage", callback);
  addEventListener("stb-member", callback);
  return () => {
    removeEventListener("storage", callback);
    removeEventListener("stb-member", callback);
  };
}
function memberHint() {
  try {
    return localStorage.getItem("stb-member") === "1";
  } catch {
    return false;
  }
}
export function MemberLabel() {
  const member = useSyncExternalStore(subscribeMemberHint, memberHint, () => false);
  return <>{member ? "Visit Portal" : "Sign in"}</>;
}
