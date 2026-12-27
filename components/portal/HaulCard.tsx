"use client";

import { fmtDate, initials, today, type PortalContext } from "@/lib/portal/deliveries";
import { calendarFile, clock, MAX_BACKUPS, spotsLeft, type Haul } from "@/lib/portal/schools";
import { deleteDoc, deleteField, doc, FieldPath, updateDoc } from "firebase/firestore";
import { useState } from "react";
import { ReviewMessage, useReviewAction } from "./useReviewAction";

const parts = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  const at = new Date(y, m - 1, d);
  const say = (o: Intl.DateTimeFormatOptions) => at.toLocaleDateString("en-US", o);
  return { day: say({ weekday: "short" }), num: String(d), month: say({ month: "short" }) };
};

export function DateTile({ date }: { date: string }) {
  const p = parts(date);
  const now = date === today();
  return (
    <span className={"haul-date" + (now ? " is-today" : "")}>
      <span className="vh">{fmtDate(date)}</span>
      <span aria-hidden="true">{now ? "Today" : p.day}</span>
      <b aria-hidden="true">{p.num}</b>
      <span aria-hidden="true">{p.month}</span>
    </span>
  );
}

function Spot({ name, me }: { name?: string; me?: boolean }) {
  return (
    <li className={"spot" + (name ? "" : " is-open") + (me ? " is-me" : "")}>
      <span className="spot-face" aria-hidden="true">
        {name ? initials({ displayName: name }) : "+"}
      </span>
      {name ? (me ? "You" : name) : "Open spot"}
    </li>
  );
}

function saveCalendar(haul: Haul, school: string, address: string) {
  const url = URL.createObjectURL(
    new Blob([calendarFile(haul, school, address, new Date())], { type: "text/calendar" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "Haul " + haul.date + ".ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** One haul: when, where, who's going, who's backup, and your own spot. */
export default function HaulCard({
  haul,
  school,
  address,
  context,
}: {
  haul: Haul;
  school: string;
  /** the fridge or pantry's address, for the calendar */
  address: string;
  context: PortalContext;
}) {
  const { db, user, role } = context;
  const { busy, msg, run } = useReviewAction();
  const [left, setLeft] = useState(false);
  const ref = doc(db, "hauls", haul.id);
  const mySpot = new FieldPath("people", user.uid);
  const myBackup = new FieldPath("backups", user.uid);
  const name = (user.displayName || user.email || "Member").slice(0, 100);

  const going = user.uid in haul.people;
  const backup = user.uid in haul.backups;
  const open = spotsLeft(haul);
  const backups = Object.entries(haul.backups);
  const canRemove = role === "admin" || haul.createdBy === user.uid;
  const crew = Object.entries(haul.people).sort(([a, x], [b, y]) =>
    a === user.uid ? -1 : b === user.uid ? 1 : x.localeCompare(y),
  );

  const act = (fn: () => Promise<unknown>) => run(fn, "");
  async function leave() {
    if (await act(() => updateDoc(ref, mySpot, deleteField()))) setLeft(true);
  }
  function remove() {
    const n = crew.length;
    const who = n + (n === 1 ? " person is" : " people are");
    if (!n || confirm(who + " signed up for this haul. Remove it?")) void act(() => deleteDoc(ref));
  }

  return (
    <li className={"haul" + (going ? " is-mine" : "")}>
      <DateTile date={haul.date} />
      <div className="haul-main">
        <h4>{haul.place}</h4>
        <p className="p-muted">
          {"Leaving at " + clock(haul.time)}
          {haul.notes ? ". " + haul.notes : ""}
        </p>
        <ul className="spots" aria-label="Who's going">
          {crew.map(([id, n]) => (
            <Spot key={id} name={n} me={id === user.uid} />
          ))}
          {Array.from({ length: open }, (_, i) => (
            <Spot key={i} />
          ))}
        </ul>
        {backups.length > 0 && (
          <p className="haul-backups">
            <b>Backup</b> {backups.map(([id, n]) => (id === user.uid ? "you" : n)).join(", ")}
          </p>
        )}
        <div className="haul-do">
          {going ? (
            <>
              <button
                type="button"
                className="btn-sm"
                onClick={() => saveCalendar(haul, school, address)}
              >
                Add to calendar
              </button>
              <button type="button" className="btn-sm quiet" disabled={busy} onClick={leave}>
                Can’t make it
              </button>
            </>
          ) : open ? (
            <button
              type="button"
              className="btn-sm solid"
              disabled={busy}
              onClick={() => {
                setLeft(false);
                void act(() =>
                  backup
                    ? updateDoc(ref, mySpot, name, myBackup, deleteField())
                    : updateDoc(ref, mySpot, name),
                );
              }}
            >
              {backup ? "Take the open spot" : "Sign up"}
            </button>
          ) : null}
          {backup ? (
            <button
              type="button"
              className="btn-sm quiet"
              disabled={busy}
              onClick={() => act(() => updateDoc(ref, myBackup, deleteField()))}
            >
              Stop being backup
            </button>
          ) : !going && backups.length < MAX_BACKUPS ? (
            <button
              type="button"
              className={"btn-sm" + (open ? " quiet" : "")}
              disabled={busy}
              onClick={() => act(() => updateDoc(ref, myBackup, name))}
            >
              Be a backup
            </button>
          ) : null}
          {canRemove && (
            <button
              type="button"
              className="btn-sm quiet haul-remove"
              disabled={busy}
              aria-label={"Remove the " + fmtDate(haul.date) + " haul"}
              onClick={remove}
            >
              Remove
            </button>
          )}
        </div>
        {left && !going && open > 0 && (
          <p className="haul-left" role="status">
            {backups.length
              ? "Your spot is open. Text " +
                backups.map(([, n]) => n).join(" or ") +
                " so they know to take it."
              : "Your spot is open and there’s no backup, so tell your group chat."}
          </p>
        )}
        {msg.kind === "err" && <ReviewMessage msg={msg} />}
      </div>
    </li>
  );
}
