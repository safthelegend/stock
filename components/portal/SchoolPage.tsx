"use client";

import { schoolColor } from "@/lib/data/schoolColors";
import { mapsUrl } from "@/lib/fridges";
import type { PortalContext } from "@/lib/portal/deliveries";
import type { Haul, Person, Place, School } from "@/lib/portal/schools";
import { useState } from "react";
import AddHauls from "./AddHauls";
import HaulCard from "./HaulCard";
import SchoolEditor from "./SchoolEditor";

const telHref = (phone: string) => "tel:" + phone.replace(/[^\d+]/g, "");
const Reach = ({ email, phone }: { email: string; phone: string }) => (
  <>
    {phone && <a href={telHref(phone)}>{phone}</a>}
    {email && <a href={"mailto:" + email}>{email}</a>}
  </>
);

const People = ({ people }: { people: Person[] }) => (
  <ul className="sch-people">
    {people.map((p, i) => (
      <li key={i}>
        <b>{p.name || p.role}</b>
        {p.name && p.role && p.role !== "Lead" && <span className="p-muted">{p.role}</span>}
        <Reach email={p.email} phone={p.phone} />
      </li>
    ))}
  </ul>
);

function PlaceItem({ p }: { p: Place }) {
  const ask = p.confirmed === "Need to ask";
  return (
    <li className="place">
      <h4>{p.name}</h4>
      <p className="place-when">
        {p.when || "Times not set"}
        <span className={"sch-tag" + (ask ? " is-ask" : "")}>{p.confirmed}</span>
      </p>
      {p.address && (
        <a href={mapsUrl(p.address)} target="_blank" rel="noopener">
          {p.address}
        </a>
      )}
      {(p.contact || p.email || p.phone) && (
        <p className="place-who">
          {p.contact && <b>{p.contact}</b>}
          <Reach email={p.email} phone={p.phone} />
        </p>
      )}
      {p.notes && <p className="p-muted">{p.notes}</p>}
    </li>
  );
}

function Places({ title, places }: { title: string; places: Place[] }) {
  if (!places.length) return null;
  return (
    <section>
      <h3>{title}</h3>
      <ul className="places">
        {places.map((p, i) => (
          <PlaceItem key={i} p={p} />
        ))}
      </ul>
    </section>
  );
}

/** One school: its hauls beside where they go and who to talk to. */
export default function SchoolPage({
  school,
  hauls,
  staff,
  context,
  onBack,
}: {
  school: School;
  hauls: Haul[];
  staff: Person[];
  context: PortalContext;
  onBack: () => void;
}) {
  const [mode, setMode] = useState<"view" | "edit" | "add">("view");
  const isAdmin = context.role === "admin";
  const c = schoolColor(school.id);
  const main = school.places.filter((p) => !p.backup);
  const backup = school.places.filter((p) => p.backup);
  const addressOf = (name: string) => school.places.find((p) => p.name === name)?.address || "";

  return (
    <>
      <header className="sch-head" style={{ background: c.bg, color: c.ink }}>
        <img src={"/assets/schools/stocky/" + school.id + ".png"} width={168} height={168} alt="" />
        <div>
          <button type="button" className="sch-back" onClick={onBack}>
            All schools
          </button>
          <h2 id="schName" tabIndex={-1}>
            {school.name}
          </h2>
          {school.address && <p>{school.address}</p>}
        </div>
        {isAdmin && mode !== "edit" && (
          <button type="button" className="sch-edit" onClick={() => setMode("edit")}>
            Edit
          </button>
        )}
      </header>
      {mode === "edit" ? (
        <SchoolEditor
          db={context.db}
          school={school}
          staff={staff}
          onDone={() => setMode("view")}
        />
      ) : (
        <div className="sch-cols">
          <section>
            <div className="sch-bar">
              <h3>Hauls</h3>
              {mode === "view" && school.places.length > 0 && (
                <button type="button" className="btn-sm" onClick={() => setMode("add")}>
                  Add hauls
                </button>
              )}
            </div>
            {school.notes && <p className="sch-note">{school.notes}</p>}
            {mode === "add" && (
              <AddHauls context={context} school={school} onDone={() => setMode("view")} />
            )}
            {hauls.length ? (
              <ul className="hauls">
                {hauls.map((h) => (
                  <HaulCard
                    key={h.id}
                    haul={h}
                    school={school.name}
                    address={addressOf(h.place)}
                    context={context}
                  />
                ))}
              </ul>
            ) : (
              mode === "view" && (
                <p className="sch-none">
                  {school.places.length
                    ? "No hauls planned yet. Add some so people can sign up."
                    : "This school needs a fridge or pantry before you can plan hauls."}
                </p>
              )
            )}
          </section>
          <div className="sch-side">
            <Places title="Drop off at" places={main} />
            <Places title={main.length ? "If that’s full" : "Could drop off at"} places={backup} />
            <section>
              <h3>Leads</h3>
              {school.leads.length ? (
                <People people={school.leads} />
              ) : (
                <p className="p-muted">No lead yet.</p>
              )}
            </section>
            {isAdmin && staff.length > 0 && (
              <section>
                <h3>School staff</h3>
                <People people={staff} />
                <p className="p-muted">Only admins see this.</p>
              </section>
            )}
          </div>
        </div>
      )}
    </>
  );
}
