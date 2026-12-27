"use client";

import {
  CONFIRMED,
  MAX_ROWS,
  person,
  place,
  school as cleanSchool,
  staffOf,
  type Confirmed,
  type Person,
  type Place,
  type School,
} from "@/lib/portal/schools";
import { doc, serverTimestamp, writeBatch, type Firestore } from "firebase/firestore";
import { useState } from "react";
import { ReviewMessage, useReviewAction } from "./useReviewAction";

function Text({
  label,
  value,
  onChange,
  max = 160,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  max?: number;
}) {
  return (
    <label>
      {label}
      <input type="text" maxLength={max} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

/** A list whose rows can be changed, added and removed. */
function Rows<T>({
  title,
  add,
  rows,
  blank,
  onChange,
  children,
}: {
  title: string;
  add: string;
  rows: T[];
  blank: () => T;
  onChange: (rows: T[]) => void;
  children: (row: T, set: (part: Partial<T>) => void) => React.ReactNode;
}) {
  return (
    <fieldset className="p-fieldset sch-rows">
      <legend>{title}</legend>
      {rows.map((row, i) => (
        <div className="sch-row" key={i}>
          <div className="p-grid">
            {children(row, (part) =>
              onChange(rows.map((r, at) => (at === i ? { ...r, ...part } : r))),
            )}
          </div>
          <button
            type="button"
            className="p-link"
            aria-label={"Remove " + title.toLowerCase() + " " + (i + 1)}
            onClick={() => onChange(rows.filter((_, at) => at !== i))}
          >
            Remove
          </button>
        </div>
      ))}
      {rows.length < MAX_ROWS && (
        <button type="button" className="btn-sm" onClick={() => onChange([...rows, blank()])}>
          {add}
        </button>
      )}
    </fieldset>
  );
}

const personFields = (p: Person, set: (part: Partial<Person>) => void) => (
  <>
    <Text label="Name" value={p.name} max={80} onChange={(name) => set({ name })} />
    <Text label="Role" value={p.role} max={80} onChange={(role) => set({ role })} />
    <Text label="Email" value={p.email} max={120} onChange={(email) => set({ email })} />
    <Text label="Phone" value={p.phone} max={40} onChange={(phone) => set({ phone })} />
  </>
);

/** Admins change a school's page here. */
export default function SchoolEditor({
  db,
  school,
  staff,
  onDone,
}: {
  db: Firestore;
  school: School;
  staff: Person[];
  onDone: () => void;
}) {
  const [s, setS] = useState(school);
  const [people, setPeople] = useState(staff);
  const { busy, msg, run } = useReviewAction();
  const set = (part: Partial<School>) => setS({ ...s, ...part });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const { id, ...data } = cleanSchool(s.id, { ...s });
    const ok = await run(async () => {
      const batch = writeBatch(db);
      batch.set(doc(db, "schools", id), { ...data, updatedAt: serverTimestamp() });
      batch.set(doc(db, "schoolStaff", id), {
        people: staffOf(people),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    }, "Saved.");
    if (ok) onDone();
  }

  return (
    <form className="p-card p-form" onSubmit={save}>
      <div className="p-grid">
        <Text label="School" value={s.name} max={80} onChange={(name) => set({ name })} />
        <Text label="Address" value={s.address} onChange={(address) => set({ address })} />
      </div>
      <label>
        Notes everyone sees
        <textarea
          rows={2}
          maxLength={500}
          value={s.notes}
          onChange={(e) => set({ notes: e.target.value })}
        />
      </label>
      <Rows<Place>
        title="Fridges and pantries"
        add="Add a place"
        rows={s.places}
        blank={place}
        onChange={(places) => set({ places })}
      >
        {(p, setP) => (
          <>
            <Text label="Name" value={p.name} max={80} onChange={(name) => setP({ name })} />
            <Text label="Type" value={p.kind} max={40} onChange={(kind) => setP({ kind })} />
            <label>
              Main or backup
              <select
                value={p.backup ? "Backup" : "Main"}
                onChange={(e) => setP({ backup: e.target.value === "Backup" })}
              >
                <option>Main</option>
                <option>Backup</option>
              </select>
            </label>
            <Text label="Address" value={p.address} onChange={(address) => setP({ address })} />
            <Text label="When we can drop off" value={p.when} onChange={(when) => setP({ when })} />
            <label>
              How we know the times
              <select
                value={p.confirmed}
                onChange={(e) => setP({ confirmed: e.target.value as Confirmed })}
              >
                {CONFIRMED.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <Text
              label="Contact"
              value={p.contact}
              max={80}
              onChange={(contact) => setP({ contact })}
            />
            <Text label="Email" value={p.email} max={120} onChange={(email) => setP({ email })} />
            <Text label="Phone" value={p.phone} max={40} onChange={(phone) => setP({ phone })} />
            <Text label="Notes" value={p.notes} max={300} onChange={(notes) => setP({ notes })} />
          </>
        )}
      </Rows>
      <Rows<Person>
        title="Leads"
        add="Add a lead"
        rows={s.leads}
        blank={person}
        onChange={(leads) => set({ leads })}
      >
        {personFields}
      </Rows>
      <Rows<Person>
        title="School staff"
        add="Add staff"
        rows={people}
        blank={person}
        onChange={setPeople}
      >
        {personFields}
      </Rows>
      <div className="p-actions">
        <button type="submit" className="btn-sm solid" disabled={busy}>
          Save
        </button>
        <button type="button" className="btn-sm" disabled={busy} onClick={onDone}>
          Cancel
        </button>
      </div>
      <ReviewMessage msg={msg} />
    </form>
  );
}
