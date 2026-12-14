"use client";

import CardboardBox from "@/components/site/CardboardBox";
import { fetchPublicPhoto } from "@/lib/publicLog";
import { useEffect, useMemo, useRef, useState } from "react";
import DeliveryItem, { Chev, type PhotoSource, type ViewPhoto } from "./DeliveryItem";
import { FILTERS, lbs, longDay, type LogRow, type LogStatus } from "./logData";

/* The log, one day at a time. Days are dropdowns, newest first, and the
   newest starts open. Each delivery is one line with "See details", which
   opens where it went, its weight and foods, and its photo (fetched only
   then). What's open stays open when the log updates live. */

function DayGroup({
  date,
  rows,
  open,
  onToggle,
  openRows,
  onToggleRow,
  source,
  onView,
}: {
  date: string;
  rows: LogRow[];
  open: boolean;
  onToggle: (d: string) => void;
  openRows: Set<string>;
  onToggleRow: (id: string) => void;
  source: PhotoSource;
  onView: ViewPhoto;
}) {
  const total = rows.reduce((t, r) => t + r.weightLbs, 0);
  return (
    <section className={"day" + (open ? " is-open" : "")}>
      <button
        className="day-head"
        type="button"
        aria-expanded={open}
        aria-controls={"day-" + date}
        onClick={() => onToggle(date)}
      >
        <span className="day-date">{longDay(date)}</span>
        <span className="day-sum">
          {rows.length + (rows.length === 1 ? " delivery · " : " deliveries · ") + lbs(total)}
        </span>
        <Chev />
      </button>
      <div className="fold">
        <div className="fold-in" id={"day-" + date}>
          <ul className="dlist">
            {rows.map((r) => (
              <DeliveryItem
                key={r.id}
                r={r}
                open={openRows.has(r.id)}
                onToggle={onToggleRow}
                source={source}
                onView={onView}
              />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function toggled(set: Set<string>, k: string): Set<string> {
  const n = new Set(set);
  if (n.has(k)) n.delete(k);
  else n.add(k);
  return n;
}

export default function DeliveryLog({ rows, failed }: { rows: LogRow[] | null; failed: boolean }) {
  const [filter, setFilter] = useState<LogStatus>("accepted");
  const [openDays, setOpenDays] = useState<Set<string>>(() => new Set());
  const [openRows, setOpenRows] = useState<Set<string>>(() => new Set());
  const [firstPaint, setFirstPaint] = useState(true);
  const [daysShown, setDaysShown] = useState(7);
  const [big, setBig] = useState<{ src: string; alt: string } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  // Newest day first; within a day, by school.
  const shown = useMemo(
    () =>
      (rows || [])
        .filter((r) => r.status === filter)
        .sort(
          (a, b) =>
            String(b.date).localeCompare(String(a.date)) ||
            String(a.school || "~").localeCompare(String(b.school || "~")) ||
            String(a.id).localeCompare(String(b.id)),
        ),
    [rows, filter],
  );
  const { byDay, order } = useMemo(() => {
    const byDay: Record<string, LogRow[]> = {},
      order: string[] = [];
    shown.forEach((r) => {
      if (!byDay[r.date]) {
        byDay[r.date] = [];
        order.push(r.date);
      }
      byDay[r.date].push(r);
    });
    return { byDay, order };
  }, [shown]);

  // The newest day starts open (the first time there is one).
  if (firstPaint && rows && order.length) {
    setFirstPaint(false);
    setOpenDays((s) => new Set(s).add(order[0]));
  }

  /* Photos: one request each, remembered for the page's life. A failed one
     tries again twice on its own (after 1.5 s, then 5 s). */
  const ac = useRef<AbortController | null>(null);
  useEffect(() => {
    const c = new AbortController();
    ac.current = c;
    return () => {
      c.abort();
      ac.current = null;
    };
  }, []);
  const source = useMemo<PhotoSource>(() => {
    const cache = new Map<string, Promise<string | null>>();
    const wait = (ms: number, signal?: AbortSignal) =>
      new Promise<void>((ok, no) => {
        const t = setTimeout(ok, ms);
        signal?.addEventListener(
          "abort",
          () => {
            clearTimeout(t);
            no(new Error("aborted"));
          },
          { once: true },
        );
      });
    const getPhoto = (key: string, left: number): Promise<string | null> => {
      const signal = ac.current?.signal;
      return fetchPublicPhoto(key, signal).catch((err) => {
        if (!left || signal?.aborted) throw err;
        return wait(left === 2 ? 1500 : 5000, signal).then(() => getPhoto(key, left - 1));
      });
    };
    return {
      get(key) {
        let p = cache.get(key);
        if (!p) {
          p = getPhoto(key, 2);
          cache.set(key, p);
        }
        return p;
      },
      forget(key) {
        cache.delete(key);
      },
    };
  }, []);

  const onView = useMemo<ViewPhoto>(
    () => (src, alt) => {
      setBig({ src, alt });
      dialog.current?.showModal();
    },
    [],
  );
  const toggleDay = useMemo(() => (d: string) => setOpenDays((s) => toggled(s, d)), []);
  const toggleRow = useMemo(() => (id: string) => setOpenRows((s) => toggled(s, id)), []);

  const left = order.length - daysShown;
  const total = shown.reduce((t, r) => t + r.weightLbs, 0);

  let emptyMsg = "Loading the log…",
    emptySub = "";
  if (rows && !rows.length) {
    emptyMsg = "The log opens with the first delivery.";
    emptySub =
      "Nothing has been logged yet. Every delivery will show up here as soon as a member logs it.";
  } else if (rows && !shown.length) {
    emptyMsg = filter === "pending" ? "Nothing awaiting review." : "No verified deliveries yet.";
    emptySub =
      filter === "pending"
        ? "Every delivery logged so far has been checked."
        : "Deliveries show up here once an admin checks them.";
  } else if (!rows && failed) {
    emptyMsg = "The log couldn't load.";
    emptySub = "Check your connection and reload the page.";
  }

  return (
    <>
      <div
        id="chips"
        style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}
        role="group"
        aria-label="Filter deliveries by status"
      >
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            className="chip"
            aria-pressed={f.key === filter}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>
      <div className="manifest" id="manifest">
        <div className="mhead">
          <h2 className="mlabel" id="filterLabel">
            {FILTERS.find((f) => f.key === filter)!.title}
          </h2>
          <span id="shownTotal" style={{ fontVariantNumeric: "tabular-nums" }}>
            {shown.length
              ? shown.length + (shown.length === 1 ? " delivery · " : " deliveries · ") + lbs(total)
              : ""}
          </span>
        </div>
        <div
          id="mempty"
          className="empty-state"
          style={{ display: shown.length ? "none" : "flex" }}
        >
          <CardboardBox as="div" tone="green" style={{ width: "96px" }} />
          <p style={{ fontWeight: 500, fontSize: "14px", color: "var(--text)" }} id="emptyMsg">
            {emptyMsg}
          </p>
          <p
            style={{ fontSize: "12px", color: "var(--text-secondary)", maxWidth: "44ch" }}
            id="emptySub"
          >
            {emptySub}
          </p>
        </div>
        <div id="days" className="days">
          {order.slice(0, daysShown).map((d) => (
            <DayGroup
              key={d}
              date={d}
              rows={byDay[d]}
              open={openDays.has(d)}
              onToggle={toggleDay}
              openRows={openRows}
              onToggleRow={toggleRow}
              source={source}
              onView={onView}
            />
          ))}
          {left > 0 && (
            <button className="more-days" type="button" onClick={() => setDaysShown((n) => n + 7)}>
              {"Show " +
                Math.min(7, left) +
                (Math.min(7, left) === 1 ? " earlier day" : " earlier days")}
            </button>
          )}
        </div>
      </div>

      {/* A delivery's photo, larger. Click anywhere or press Escape to close. */}
      <dialog
        className="ph-view"
        id="phView"
        aria-label="Delivery photo"
        ref={dialog}
        onClick={() => dialog.current?.close()}
      >
        <img src={big?.src || undefined} alt={big?.alt || ""} />
      </dialog>
    </>
  );
}
