"use client";

import { useEffect, useState, type ReactNode } from "react";

/* A card or block whose panel opens with a "+ / −" button (.doc-toggle):
   the "doc-open" class goes on the wrapper, as before. A wrapper whose id
   starts with "doc-" also opens when the page's URL arrives at (or changes
   to) "#<id>". */

export interface DocDisclosureProps {
  id: string;
  className: string;
  /** e.g. data-disclosure="" */
  attrs?: Record<string, string>;
  /** content before the button (kicker, text…) */
  head?: ReactNode;
  label: string;
  /** the panel's id, for aria-controls */
  panelId?: string;
  children: ReactNode;
}

export default function DocDisclosure({
  id,
  className,
  attrs,
  head,
  label,
  panelId,
  children,
}: DocDisclosureProps) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!/^doc-/.test(id)) return;
    const fromHash = () => {
      if (location.hash === "#" + id) setOpen(true);
    };
    fromHash();
    addEventListener("hashchange", fromHash);
    /* router.push("/getting-started#doc-…") (the command palette) changes the
       URL without a hashchange event; the Navigation API still sees it. */
    const nav = (window as unknown as { navigation?: EventTarget }).navigation;
    const onEntry = () => setTimeout(fromHash, 0);
    nav?.addEventListener("currententrychange", onEntry);
    return () => {
      removeEventListener("hashchange", fromHash);
      nav?.removeEventListener("currententrychange", onEntry);
    };
  }, [id]);
  return (
    <div className={className + (open ? " doc-open" : "")} id={id} {...attrs}>
      {head}
      <button
        type="button"
        className="doc-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
      >
        {label}{" "}
        <span className="doc-caret" aria-hidden="true">
          {open ? "−" : "+"}
        </span>
      </button>
      <div className="doc-panel" id={panelId}>
        {children}
      </div>
    </div>
  );
}
