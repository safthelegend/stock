"use client";

import { mapsUrl } from "@/lib/fridges";
import { errCode, errMessage, fmtDate, today, type PortalContext } from "@/lib/portal/deliveries";
import {
  byDay,
  clock,
  readSchoolFile,
  school as cleanSchool,
  spotsLeft,
  staffOf,
  type DropDay,
  type Person,
  type Place,
  type School,
} from "@/lib/portal/schools";
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  FieldPath,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { useEffect, useMemo, useRef, useState } from "react";
import AddDays from "./AddDays";
import SchoolEditor from "./SchoolEditor";
import { ReviewMessage, useReviewAction } from "./useReviewAction";

/* One page per school: who runs it, where its food goes and when those places
   take it, and the drop-off days people sign up for. Members see all of it
   except the school's staff, which only admins can read (firestore.rules). */

const Logo = ({ id, size }: { id: string; size: number }) => (
  <img
    className="sch-logo"
    src={"/assets/schools/stocky/" + id + ".png"}
    width={size}
    height={size}
    alt=""
    onError={(e) => {
      e.currentTarget.style.visibility = "hidden";
    }}
  />
);

const telHref = (phone: string) => "tel:" + phone.replace(/[^\d+]/g, "");
function Reach({ email, phone }: { email: string; phone: string }) {
  if (!email && !phone) return null;
  return (
    <span className="sch-reach">
      {email && <a href={"mailto:" + email}>{email}</a>}
      {phone && <a href={telHref(phone)}>{phone}</a>}
    </span>
  );
}
const People = ({ people }: { people: Person[] }) => (
  <ul className="sch-people">
    {people.map((p, i) => (
      <li key={i}>
        <b>{p.name || "No name yet"}</b>
        {p.role && <span className="p-muted">{p.role}</span>}
        <Reach email={p.email} phone={p.phone} />
      </li>
    ))}
  </ul>
);

function PlaceCard({ p }: { p: Place }) {
  const ask = p.confirmed === "Need to ask";
  return (
    <li className="sch-place">
      <div className="sch-place-head">
        <h4>{p.name}</h4>
        <span className="p-muted">
          {(p.backup ? "Backup" : "Main") + (p.kind ? ", " + p.kind.toLowerCase() : "")}
        </span>
      </div>
      <dl>
        <div>
          <dt>Drop off</dt>
          <dd>
            {p.when || "Times not set"}{" "}
            <span className={"sch-tag" + (ask ? " is-ask" : "")}>{p.confirmed}</span>
          </dd>
        </div>
        {p.address && (
          <div>
            <dt>Address</dt>
            <dd>
              <a href={mapsUrl(p.address)} target="_blank" rel="noopener">
                {p.address}
              </a>
            </dd>
          </div>
        )}
        {(p.contact || p.email || p.phone) && (
          <div>
            <dt>Contact</dt>
            <dd>
              {p.contact} <Reach email={p.email} phone={p.phone} />
            </dd>
          </div>
        )}
        {p.notes && (
          <div>
            <dt>Notes</dt>
            <dd>{p.notes}</dd>
          </div>
        )}
      </dl>
    </li>
  );
}

function DayRow({
  d,
  context,
  canRemove,
}: {
  d: DropDay;
  context: PortalContext;
  canRemove: boolean;
}) {
  const { busy, msg, run } = useReviewAction();
  const { db, user } = context;
  const going = user.uid in d.people;
  const left = spotsLeft(d);
  const ref = doc(db, "dropDays", d.id);
  const me = new FieldPath("people", user.uid);
  const name = (user.displayName || user.email || "Member").slice(0, 100);
  return (
    <li className={"sch-day" + (going ? " is-mine" : "")}>
      <div className="sch-when">
        <b>{fmtDate(d.date)}</b>
        <span>{clock(d.time)}</span>
      </div>
      <div className="sch-trip">
        <b>{d.place}</b>
        <span className="p-muted">{Object.values(d.people).sort().join(", ") || "Nobody yet"}</span>
        {d.notes && <span className="p-muted">{d.notes}</span>}
        {msg.kind === "err" && <ReviewMessage msg={msg} />}
      </div>
      <span className={"sch-tag" + (left ? " is-ask" : "")}>
        {left ? "Needs " + left + " more" : "Full"}
      </span>
      <div className="sch-day-do">
        {going ? (
          <button
            type="button"
            className="btn-sm"
            disabled={busy}
            onClick={() => run(() => updateDoc(ref, me, deleteField()), "")}
          >
            Can’t make it
          </button>
        ) : left ? (
          <button
            type="button"
            className="btn-sm solid"
            disabled={busy}
            onClick={() => run(() => updateDoc(ref, me, name), "")}
          >
            Sign up
          </button>
        ) : null}
        {canRemove && (
          <button
            type="button"
            className="btn-sm quiet"
            disabled={busy}
            aria-label={"Remove " + fmtDate(d.date) + ", " + d.place}
            onClick={() => {
              const n = Object.keys(d.people).length;
              if (
                !n ||
                confirm(
                  n +
                    (n === 1 ? " person is" : " people are") +
                    " signed up for this day. Remove it?",
                )
              )
                void run(() => deleteDoc(ref), "");
            }}
          >
            Remove
          </button>
        )}
      </div>
    </li>
  );
}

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

export default function SchoolsTab({
  context,
  hidden,
}: {
  context: PortalContext;
  hidden: boolean;
}) {
  const { db, user, role, verified } = context;
  const isAdmin = role === "admin";
  const allowed = verified || isAdmin;
  // Nothing is read until the tab is first opened: every row counts against the daily quota.
  const [opened, setOpened] = useState(false);
  if (!hidden && allowed && !opened) setOpened(true);

  const [schools, setSchools] = useState<School[] | null>(null);
  const [days, setDays] = useState<DropDay[]>([]);
  const [staff, setStaff] = useState<Record<string, Person[]>>({});
  const [error, setError] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [mode, setMode] = useState<"view" | "edit" | "add">("view");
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
        query(collection(db, "dropDays"), where("date", ">=", today())),
        (snap) => setDays(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as DropDay).sort(byDay)),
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
  const mine = useMemo(() => days.filter((d) => user.uid in d.people), [days, user.uid]);
  const nameOf = (id: string) => schools?.find((s) => s.id === id)?.name || id;
  const theirs = open ? days.filter((d) => d.school === open.id) : [];

  function show(id: string | null) {
    setPicked(id);
    setMode("view");
    requestAnimationFrame(() => {
      top.current?.scrollIntoView({ block: "start" });
      document.getElementById(id ? "schName" : "schList")?.focus({ preventScroll: true });
    });
  }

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
        <>
          <button type="button" className="p-link" onClick={() => show(null)}>
            All schools
          </button>
          <header className="sch-head">
            <Logo id={open.id} size={84} />
            <div>
              <h2 id="schName" tabIndex={-1}>
                {open.name}
              </h2>
              {open.address && <p className="p-muted">{open.address}</p>}
            </div>
            {isAdmin && mode !== "edit" && (
              <button type="button" className="btn-sm" onClick={() => setMode("edit")}>
                Edit
              </button>
            )}
          </header>
          {mode === "edit" ? (
            <SchoolEditor
              key={open.id}
              db={db}
              school={open}
              staff={staff[open.id] || []}
              onDone={() => setMode("view")}
            />
          ) : (
            <>
              {open.notes && <p className="sch-note">{open.notes}</p>}
              <section aria-labelledby="schDays">
                <div className="sch-bar">
                  <h3 id="schDays">Drop-off days</h3>
                  {mode === "view" && open.places.length > 0 && (
                    <button type="button" className="btn-sm" onClick={() => setMode("add")}>
                      Add days
                    </button>
                  )}
                </div>
                {mode === "add" && (
                  <AddDays context={context} school={open} onDone={() => setMode("view")} />
                )}
                {theirs.length ? (
                  <ul className="sch-days">
                    {theirs.map((d) => (
                      <DayRow
                        key={d.id}
                        d={d}
                        context={context}
                        canRemove={isAdmin || d.createdBy === user.uid}
                      />
                    ))}
                  </ul>
                ) : (
                  mode === "view" && <p className="p-muted">No days planned yet.</p>
                )}
              </section>
              <section aria-labelledby="schPlaces">
                <h3 id="schPlaces">Fridges and pantries</h3>
                {open.places.length ? (
                  <ul className="sch-places">
                    {open.places.map((p, i) => (
                      <PlaceCard key={i} p={p} />
                    ))}
                  </ul>
                ) : (
                  <p className="p-muted">No drop-off picked yet.</p>
                )}
              </section>
              <section aria-labelledby="schLeads">
                <h3 id="schLeads">Leads</h3>
                {open.leads.length ? (
                  <People people={open.leads} />
                ) : (
                  <p className="p-muted">No lead yet.</p>
                )}
              </section>
              {isAdmin && (
                <section aria-labelledby="schStaff">
                  <h3 id="schStaff">School staff (only admins see this)</h3>
                  {staff[open.id]?.length ? (
                    <People people={staff[open.id]} />
                  ) : (
                    <p className="p-muted">Nobody added yet.</p>
                  )}
                </section>
              )}
            </>
          )}
        </>
      ) : (
        <>
          {mine.length > 0 && (
            <section aria-labelledby="schMine">
              <h2 id="schMine">You’re signed up for</h2>
              <ul className="sch-mine">
                {mine.slice(0, 5).map((d) => (
                  <li key={d.id}>
                    <button type="button" className="p-link" onClick={() => show(d.school)}>
                      {fmtDate(d.date) + (d.time ? ", " + clock(d.time) : "")}
                    </button>{" "}
                    {nameOf(d.school) + " to " + d.place}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <h2 id="schList" tabIndex={-1}>
            Schools
          </h2>
          {schools.length ? (
            <ul className="sch-grid">
              {schools.map((s) => {
                const next = days.find((d) => d.school === s.id && spotsLeft(d));
                return (
                  <li key={s.id}>
                    <button type="button" onClick={() => show(s.id)}>
                      <Logo id={s.id} size={64} />
                      <b>{s.name}</b>
                      {next && (
                        <span className="sch-tag is-ask">
                          {"Need people " + fmtDate(next.date).replace(/^\w+, /, "")}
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
