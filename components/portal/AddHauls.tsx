"use client";

import { today, type PortalContext } from "@/lib/portal/deliveries";
import { datesBetween, MAX_DAYS, type School } from "@/lib/portal/schools";
import { collection, doc, serverTimestamp, writeBatch } from "firebase/firestore";
import { useState } from "react";
import { ReviewMessage, useReviewAction } from "./useReviewAction";

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri"];

/** One trip, or the same trip on chosen weekdays between two dates. */
export default function AddHauls({
  context,
  school,
  onDone,
}: {
  context: PortalContext;
  school: School;
  onDone: () => void;
}) {
  const { db, user } = context;
  const [place, setPlace] = useState(school.places[0]?.name || "");
  const [from, setFrom] = useState(today);
  const [until, setUntil] = useState(from);
  const [week, setWeek] = useState([1, 2, 3, 4, 5]);
  const [time, setTime] = useState("15:30");
  const [need, setNeed] = useState(2);
  const [notes, setNotes] = useState("");
  const { busy, msg, run } = useReviewAction();
  const dates = from === until ? [from].filter(Boolean) : datesBetween(from, until, week);
  const tooMany = dates.length > MAX_DAYS;
  const where = school.places.find((p) => p.name === place);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const ok = await run(async () => {
      const batch = writeBatch(db);
      for (const date of dates)
        batch.set(doc(collection(db, "hauls")), {
          school: school.id,
          date,
          time,
          place,
          need,
          people: {},
          backups: {},
          notes: notes.trim(),
          createdBy: user.uid,
          createdAt: serverTimestamp(),
        });
      await batch.commit();
    }, "Added.");
    if (ok) onDone();
  }

  return (
    <form className="p-card p-form" onSubmit={save}>
      <div className="p-grid">
        <label>
          Where
          <select value={place} onChange={(e) => setPlace(e.target.value)}>
            {school.places.map((p) => (
              <option key={p.name}>{p.name}</option>
            ))}
          </select>
          <span className="p-opt">{where?.when || "We don’t have this place’s times yet"}</span>
        </label>
        <label>
          Leaving at
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
        </label>
        <label>
          First day
          <input
            type="date"
            value={from}
            min={today()}
            required
            onChange={(e) => {
              setFrom(e.target.value);
              if (until < e.target.value) setUntil(e.target.value);
            }}
          />
        </label>
        <label>
          Last day
          <input
            type="date"
            value={until}
            min={from}
            required
            onChange={(e) => setUntil(e.target.value)}
          />
        </label>
        <label>
          People needed
          <input
            type="number"
            min={1}
            max={10}
            value={need}
            required
            onChange={(e) => setNeed(Math.min(10, Math.max(1, Math.round(+e.target.value) || 1)))}
          />
        </label>
        <label>
          Notes
          <input
            type="text"
            maxLength={300}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
      </div>
      {from !== until && (
        <fieldset className="p-fieldset sch-week">
          <legend>On</legend>
          {WEEK.map((name, i) => (
            <label key={name}>
              <input
                type="checkbox"
                checked={week.includes(i + 1)}
                onChange={(e) =>
                  setWeek(e.target.checked ? [...week, i + 1] : week.filter((d) => d !== i + 1))
                }
              />
              {name}
            </label>
          ))}
        </fieldset>
      )}
      {from !== until && (
        <p className="p-muted">School holidays aren’t skipped, so remove those days after.</p>
      )}
      <div className="p-actions">
        <button
          type="submit"
          className="btn-sm solid"
          disabled={busy || !dates.length || tooMany || !place}
        >
          {tooMany
            ? "Pick " + MAX_DAYS + " days or fewer"
            : "Add " + dates.length + (dates.length === 1 ? " haul" : " hauls")}
        </button>
        <button type="button" className="btn-sm" disabled={busy} onClick={onDone}>
          Cancel
        </button>
      </div>
      <ReviewMessage msg={msg} />
    </form>
  );
}
