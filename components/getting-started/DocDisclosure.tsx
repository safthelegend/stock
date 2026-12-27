"use client";

import { useEffect, useState, type ReactNode } from "react";

/* A block whose panel opens with a "+ / −" button (.doc-toggle):
   the "doc-open" class goes on the wrapper, as before. A wrapper whose id
   starts with "doc-" also opens when the page's URL arrives at (or changes
   to) "#<id>". */

export interface DocDisclosureProps {
  id: string;
  className: string;
  label: string;
  children: ReactNode;
}

export default function DocDisclosure({ id, className, label, children }: DocDisclosureProps) {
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
    <div className={className + (open ? " doc-open" : "")} id={id}>
      <button
        type="button"
        className="doc-toggle"
        aria-expanded={open}
        aria-controls={id + "-panel"}
        onClick={() => setOpen((o) => !o)}
      >
        {label}{" "}
        <span className="doc-caret" aria-hidden="true">
          {open ? "−" : "+"}
        </span>
      </button>
      <div className="doc-panel" id={id + "-panel"}>
        {children}
      </div>
    </div>
  );
}
