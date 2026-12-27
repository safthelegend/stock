"use client";

import { errCode, errMessage, fmtDate, today, type PortalContext } from "@/lib/portal/deliveries";
import {
  byDay,
  clock,
  readSchoolFile,
  school as cleanSchool,
  spotsLeft,
  staffOf,
  type Haul,
  type Person,
  type School,
} from "@/lib/portal/schools";
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from "firebase/firestore";
import { useEffect, useRef, useState } from "react";
import { DateTile } from "./HaulCard";
import SchoolPage from "./SchoolPage";
import { ReviewMessage, useReviewAction } from "./useReviewAction";

/* Every school, and one page for each: its hauls, where they go and who to
   talk to. Members see all of it except the school's staff, which only
   admins can read (firestore.rules). */

/** Admins only, and only while there are no schools: fill them all in at once. */
function LoadFile({ context }: { context: PortalContext }) {
  const { busy, msg, run } = useReviewAction();
  const input = useRef<HTMLInputElement>(null);
  async function load(file: File) {
    await run(async () => {
      const rows = readSchoolFile(await file.text());
      const batch = writeBatch(context.db);
      for (const { school, staff } of rows) {
        const { id, ...data } = school;
        batch.set(doc(context.db, "schools", id), { ...data, updatedAt: serverTimestamp() });
        batch.set(doc(context.db, "schoolStaff", id), {
          people: staff,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }, "Loaded.");
    if (input.current) input.current.value = "";
  }
  return (
    <div className="p-card">
      <div className="p-field">
        <label htmlFor="schFile">Load the schools file</label>
        <input
          ref={input}
          id="schFile"
          type="file"
          accept="application/json,.json"
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void load(f);
          }}
        />
      </div>
      <ReviewMessage msg={msg} />
    </div>
  );
}

/** A haul in a short list; opens its school. */
function HaulLine({ h, school, onOpen }: { h: Haul; school: string; onOpen: () => void }) {
  const left = spotsLeft(h);
  return (
    <li>
      <button type="button" className="haul-line" onClick={onOpen}>
        <DateTile date={h.date} />
        <span>
          <b>{school + " to " + h.place}</b>
          <span className="p-muted">{clock(h.time)}</span>
        </span>
        {left > 0 && <span className="sch-tag is-ask">{"Needs " + left}</span>}
      </button>
    </li>
  );
}

export default function SchoolsTab({
  context,
  hidden,
  picked,
  onPick,
}: {
  context: PortalContext;
  hidden: boolean;
  /** the school that's open, if any */
  picked: string | null;
  onPick: (id: string | null) => void;
}) {
  const { db, user, role, verified } = context;
  const isAdmin = role === "admin";
  const allowed = verified || isAdmin;
  // Nothing is read until the tab is first opened: every row counts against the daily quota.
  const [opened, setOpened] = useState(false);
  if (!hidden && allowed && !opened) setOpened(true);

  const [schools, setSchools] = useState<School[] | null>(null);
  const [hauls, setHauls] = useState<Haul[]>([]);
  const [staff, setStaff] = useState<Record<string, Person[]>>({});
  const [error, setError] = useState("");
  const top = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!opened) return;
    const fail = (err: unknown) => {
      console.error(err);
      setError(
        errCode(err) === "permission-denied"
          ? "The database isn’t set up for this tab yet. An admin needs to publish the new rules."
          : "Couldn’t load the schools: " + errMessage(err),
      );
    };
    const offs = [
      onSnapshot(
        collection(db, "schools"),
        (snap) => {
          setError("");
          setSchools(
            snap.docs
              .map((d) => cleanSchool(d.id, d.data()))
              .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name)),
          );
        },
        fail,
      ),
      onSnapshot(
        query(collection(db, "hauls"), where("date", ">=", today())),
        (snap) => setHauls(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as Haul).sort(byDay)),
        fail,
      ),
    ];
    if (isAdmin)
      offs.push(
        onSnapshot(
          collection(db, "schoolStaff"),
          (snap) =>
            setStaff(Object.fromEntries(snap.docs.map((d) => [d.id, staffOf(d.data().people)]))),
          fail,
        ),
      );
    return () => offs.forEach((off) => off());
  }, [db, opened, isAdmin]);

  const open = schools?.find((s) => s.id === picked) || null;
  const nameOf = (id: string) => schools?.find((s) => s.id === id)?.name || id;
  const mine = hauls.filter((h) => user.uid in h.people).slice(0, 4);
  const short = hauls.filter((h) => spotsLeft(h) && !(user.uid in h.people)).slice(0, 4);

  // Opening or closing a school starts at its top, and moves the keyboard there.
  const shown = open?.id || null;
  const was = useRef(shown);
  useEffect(() => {
    if (was.current === shown) return;
    was.current = shown;
    top.current?.scrollIntoView({ block: "start" });
    document.getElementById(shown ? "schName" : "schList")?.focus({ preventScroll: true });
  }, [shown]);

  const lines = (title: string, list: Haul[]) =>
    list.length > 0 && (
      <section>
        <h3>{title}</h3>
        <ul className="haul-lines">
          {list.map((h) => (
            <HaulLine key={h.id} h={h} school={nameOf(h.school)} onOpen={() => onPick(h.school)} />
          ))}
        </ul>
      </section>
    );

  return (
    <section
      ref={top}
      id="tab-schools"
      role="tabpanel"
      aria-labelledby="t-schools"
      hidden={hidden}
      className="sch"
    >
      {!allowed ? (
        <div className="p-card">
          <p className="p-muted">School pages open up once an admin verifies your account.</p>
        </div>
      ) : error ? (
        <p className="p-msg is-err">{error}</p>
      ) : !schools ? (
        <p className="p-muted p-empty">Loading the schools…</p>
      ) : open ? (
        <SchoolPage
          key={open.id}
          school={open}
          hauls={hauls.filter((h) => h.school === open.id)}
          staff={staff[open.id] || []}
          context={context}
          onBack={() => onPick(null)}
        />
      ) : (
        <>
          {(mine.length > 0 || short.length > 0) && (
            <div className="sch-next">
              {lines("Your hauls", mine)}
              {lines("Need people", short)}
            </div>
          )}
          <h3 id="schList" tabIndex={-1}>
            Schools
          </h3>
          {schools.length ? (
            <ul className="sch-grid">
              {schools.map((s) => {
                const next = hauls.find((h) => h.school === s.id);
                return (
                  <li key={s.id}>
                    <button type="button" onClick={() => onPick(s.id)}>
                      <img
                        src={"/assets/schools/stocky/" + s.id + ".png"}
                        width={248}
                        height={248}
                        alt=""
                      />
                      <b>{s.name}</b>
                      {next && (
                        <span className="p-muted">
                          {next.date === today() ? "Haul today" : "Next haul " + fmtDate(next.date)}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : isAdmin ? (
            <LoadFile context={context} />
          ) : (
            <p className="p-muted">No schools here yet.</p>
          )}
        </>
      )}
    </section>
  );
}
