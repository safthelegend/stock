"use client";

import type { PaletteItem } from "@/lib/data/palette";
import { useHydrated } from "@/lib/hooks/useHydrated";
import { searchPalette, type PaletteResult } from "@/lib/stb/palette";
import { useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/* The Cmd/Ctrl+K palette (site.js initPalette): #paletteBackdrop + #palette
   dialog appended to <body>, fuzzy search, arrow keys, Enter, Escape, focus
   trapped while open and restored on close. Use <CommandPalette> (server)
   or <SiteEffects palette>; this client part takes resolved items. */

/** A palette item; hard: navigate with a full page load (non-page destination). */
export type ResolvedPaletteItem = PaletteItem & { hard?: boolean };

function Marked({ text, hits }: { text: string; hits: number[] }) {
  const set = new Set(hits);
  return (
    <>
      {Array.from(text).map((c, i) =>
        set.has(i) ? <mark key={i}>{c}</mark> : <Fragment key={i}>{c}</Fragment>,
      )}
    </>
  );
}

export default function CommandPaletteClient({ items }: { items: ResolvedPaletteItem[] }) {
  const router = useRouter();
  const mounted = useHydrated();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const lastFocus = useRef<Element | null>(null);
  const shown: PaletteResult<ResolvedPaletteItem>[] = searchPalette(items, q.trim());

  const show = useCallback(() => {
    lastFocus.current = document.activeElement;
    setQ("");
    setSel(0);
    setOpen(true);
  }, []);
  const hide = useCallback(() => {
    setOpen(false);
    const f = lastFocus.current as HTMLElement | null;
    if (f && f.focus) f.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        if (open) hide();
        else show();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open, show, hide]);
  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);
  useEffect(() => {
    const node = list.current?.children[sel] as HTMLElement | undefined;
    if (open && node && node.scrollIntoView) node.scrollIntoView({ block: "nearest" });
  }, [sel, open, q]);

  function go(r: PaletteResult<ResolvedPaletteItem> | undefined) {
    if (!r) return;
    hide();
    const { href, run, hard } = r.it;
    if (href) {
      if (href.startsWith("#")) location.assign(href);
      else if (hard || !href.startsWith("/")) location.assign(href);
      else router.push(href);
    } else if (run) run();
  }

  if (!mounted) return null;
  return createPortal(
    <>
      <div
        id="paletteBackdrop"
        className={open ? "on" : undefined}
        inert={!open}
        aria-hidden={!open}
        onClick={hide}
      />
      <div
        id="palette"
        className={open ? "on" : undefined}
        inert={!open}
        aria-hidden={!open}
        role="dialog"
        aria-modal="true"
        aria-label="Search this site"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            hide();
            return;
          }
          if (e.key === "ArrowDown") {
            e.preventDefault();
            if (shown.length) setSel((sel + 1) % shown.length);
            return;
          }
          if (e.key === "ArrowUp") {
            e.preventDefault();
            if (shown.length) setSel((sel - 1 + shown.length) % shown.length);
            return;
          }
          if (e.key === "Enter") {
            e.preventDefault();
            go(shown[sel]);
            return;
          }
          if (e.key === "Tab") e.preventDefault();
        }}
      >
        <input
          ref={input}
          id="paletteInput"
          type="text"
          autoComplete="off"
          spellCheck={false}
          aria-label="Jump to a section or page"
          placeholder="Jump to a section, template or page…"
          role="combobox"
          aria-expanded="true"
          aria-controls="paletteList"
          aria-autocomplete="list"
          aria-activedescendant={shown.length ? "pal-" + sel : ""}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setSel(0);
          }}
        />
        <ul ref={list} id="paletteList" role="listbox" aria-label="Results">
          {shown.map((r, i) => (
            <li
              key={r.it.label + r.it.href}
              role="option"
              id={"pal-" + i}
              aria-selected={i === sel}
              onClick={() => go(r)}
              onMouseMove={() => {
                if (i !== sel) setSel(i);
              }}
            >
              <button type="button" tabIndex={-1}>
                <span className="kind">{r.it.kind}</span>
                <span>
                  {r.hits.length ? <Marked text={r.it.label} hits={r.hits} /> : r.it.label}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p id="paletteEmpty" hidden={shown.length > 0}>
          Nothing matches that.
        </p>
        <div id="paletteHint">
          <span>↑↓ move</span>
          <span>↵ open</span>
          <span>esc close</span>
        </div>
      </div>
    </>,
    document.body,
  );
}
