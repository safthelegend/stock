"use client";

import type { ComboOption } from "@/lib/portal/deliveries";
import { Fragment, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { PortalIcon, type PortalIconName } from "./ui";

/* ---------- pick-from-list field (portal.js combo) ----------
   A text box you can type into to search, but that only ever holds one of
   the options. Leave it with anything else typed in and it goes back to the
   last pick. Follows the ARIA combobox pattern, so arrow keys, Enter and
   Escape work, and screen readers hear the list.
   The ref handle: { value(), focus() } (focus marks it invalid). */

export interface ComboHandle {
  value(): string;
  focus(): void;
}

const norm = (s: string) =>
  String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** What an option is called on screen. */
const called = (x: ComboOption) => x.label || x.name;

export default function Combo({
  id,
  options,
  value,
  placeholder,
  empty,
  detailIcon,
  onPick,
  describedBy,
  ref,
}: {
  id: string;
  options: ComboOption[];
  value?: string;
  placeholder?: string;
  empty?: string;
  detailIcon?: PortalIconName;
  /** told the pick's name whenever it changes ("" when cleared) */
  onPick?: (name: string) => void;
  /** the id of a message about this field */
  describedBy?: string;
  ref?: Ref<ComboHandle>;
}) {
  const [picked, setPicked] = useState<ComboOption | null>(
    () => options.find((x) => x.name === value) || null,
  );
  const [text, setText] = useState(() => (picked ? called(picked) : ""));
  // `value` can change from outside too (the Directions tab is prefilled).
  const [given, setGiven] = useState(value);
  if (value !== given) {
    setGiven(value);
    if ((value || "") !== (picked?.name || "")) {
      const x = options.find((o) => o.name === value) || null;
      setPicked(x);
      setText(x ? called(x) : "");
    }
  }
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const [invalid, setInvalid] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);

  useImperativeHandle(
    ref,
    () => ({
      value: () => (picked ? picked.name : ""),
      focus: () => {
        setInvalid(true);
        input.current?.focus();
      },
    }),
    [picked],
  );

  const words = norm(query).split(" ").filter(Boolean);
  const shown = options.filter((x) => {
    const hay = norm(called(x) + " " + (x.search || x.meta || ""));
    return words.every((w) => hay.includes(w));
  });

  // Keep the highlighted option in view.
  useEffect(() => {
    if (!open || active < 0) return;
    list.current
      ?.querySelector("#" + CSS.escape(id + "-o" + active))
      ?.scrollIntoView({ block: "nearest" });
  }, [open, active, id]);

  // Typing highlights the best match, so Enter takes it. Just opening the
  // list highlights the current pick, if there is one.
  function openList(q: string) {
    const w = norm(q).split(" ").filter(Boolean);
    const s = options.filter((x) => {
      const hay = norm(called(x) + " " + (x.search || x.meta || ""));
      return w.every((ww) => hay.includes(ww));
    });
    setQuery(q);
    setOpen(true);
    setActive(!s.length ? -1 : norm(q) ? 0 : s.indexOf(picked as ComboOption));
  }
  function close() {
    setOpen(false);
    setActive(-1);
  }
  function choose(x: ComboOption) {
    setPicked(x);
    setText(called(x));
    setInvalid(false);
    close();
    if (x !== picked) onPick?.(x.name);
  }
  // On leaving: keep an exact match, otherwise go back to the last pick.
  function settle() {
    const typed = norm(text);
    if (!typed) {
      if (picked) onPick?.("");
      setPicked(null);
      setText("");
      return;
    }
    const exact = options.find((x) => norm(called(x)) === typed);
    if (exact) {
      choose(exact);
      return;
    }
    setText(picked ? called(picked) : "");
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        openList("");
        return;
      }
      if (!shown.length) return;
      if (active < 0) setActive(e.key === "ArrowDown" ? 0 : shown.length - 1);
      else setActive((active + (e.key === "ArrowDown" ? 1 : -1) + shown.length) % shown.length);
    } else if (e.key === "Enter") {
      if (open && active >= 0 && shown[active]) {
        e.preventDefault();
        choose(shown[active]);
      }
    } else if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        e.stopPropagation();
        close();
        setText(picked ? called(picked) : "");
      }
    }
  }

  const detail = picked ? picked.detail || "" : "";
  let lastGroup: string | null = null;
  const groups: { label: string; gid: string; opts: { x: ComboOption; i: number }[] }[] = [];
  shown.forEach((x, i) => {
    if (x.group !== lastGroup) {
      lastGroup = x.group;
      groups.push({ label: x.group, gid: id + "-g" + i, opts: [] });
    }
    groups[groups.length - 1].opts.push({ x, i });
  });

  return (
    <div className="cb-field">
      <div className={"cb" + (open ? " is-open" : "") + (invalid ? " is-invalid" : "")}>
        <input
          ref={input}
          type="text"
          id={id}
          placeholder={placeholder || ""}
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open ? "true" : "false"}
          aria-controls={id + "-list"}
          aria-activedescendant={
            open && active >= 0 && shown[active] ? id + "-o" + active : undefined
          }
          aria-invalid={invalid ? "true" : undefined}
          aria-describedby={describedBy}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            openList(e.target.value);
          }}
          onFocus={() => {
            if (!open) openList("");
          }}
          onClick={() => {
            if (!open) openList("");
          }}
          onBlur={() => {
            close();
            settle();
          }}
          onKeyDown={onKeyDown}
        />
        <button
          type="button"
          className="cb-toggle"
          tabIndex={-1}
          aria-label="Show the list"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (!open) {
              input.current?.focus();
              openList("");
            } else close();
          }}
        >
          <PortalIcon name="chevron" />
        </button>
        <div id={id + "-list"} className="cb-list" role="listbox" hidden={!open} ref={list}>
          {open &&
            (!shown.length ? (
              <div className="cb-empty">{empty || "Nothing matches."}</div>
            ) : (
              groups.map((g) => (
                <div key={g.gid} className="cb-group" role="group" aria-labelledby={g.gid}>
                  <div id={g.gid} className="cb-group-l">
                    {g.label}
                  </div>
                  {g.opts.map(({ x, i }) => (
                    <Fragment key={i}>
                      <div
                        id={id + "-o" + i}
                        className={"cb-opt" + (i === active ? " is-active" : "")}
                        role="option"
                        aria-selected={x === picked ? "true" : "false"}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => choose(x)}
                      >
                        <span className="cb-name">{called(x)}</span>
                        {x.meta ? <span className="cb-meta">{x.meta}</span> : null}
                      </div>
                    </Fragment>
                  ))}
                </div>
              ))
            ))}
        </div>
      </div>
      <p className="cb-detail" hidden={!detail}>
        {detail ? (
          <>
            <PortalIcon name={detailIcon || "pin"} />
            <span>{detail}</span>
          </>
        ) : null}
      </p>
    </div>
  );
}
