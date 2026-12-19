"use client";

import TempChart from "@/components/site/TempChart";
import { findDropoff } from "@/lib/data/dropoffs";
import { fmtDate, type Delivery } from "@/lib/portal/deliveries";
import { describe, SAFE_MAX_F, summary } from "@/lib/stb/tempchart";
import { PortalIcon } from "./ui";

/* Read-only view of one delivery (portal.js deliveryDetails + tempBlock). */

/* The delivery's temperature log, if the box sensor recorded one. */
function TempBlock({ temps }: { temps: Delivery["temps"] }) {
  const s = summary(temps);
  if (!s) return null;
  return (
    <div className="d-temps">
      <p className="d-temps-head">
        <b>Temperature</b>
        <span className={s.over ? "d-temps-warm" : "p-muted"}>
          {s.over
            ? s.over + " of " + s.count + " readings above " + SAFE_MAX_F + "°F"
            : "Stayed at or below " + SAFE_MAX_F + "°F"}
        </span>
      </p>
      <TempChart readings={temps} />
      <p className="p-muted">{describe(temps)}</p>
    </div>
  );
}

export default function DeliveryDetails({ d }: { d: Delivery }) {
  const drop = findDropoff(d.toSite);
  const items = d.items || [];
  const foods = items.length;
  const fact = (k: string, val: string) => (
    <div>
      <dt>{k}</dt>
      <dd>{val}</dd>
    </div>
  );
  return (
    <div className="d-body">
      {d.boxId ? (
        <p className="d-boxid">
          <span className="d-boxid-l">Box</span>
          <code>{d.boxId}</code>
        </p>
      ) : null}
      <p className="d-route">
        {d.fromSchool}
        <span className="d-arrow">
          <span aria-hidden="true"> → </span>
          <span className="vh"> to </span>
        </span>
        {d.toSite}
      </p>
      {drop ? (
        <p className="d-addr">
          <PortalIcon name="pin" />
          {drop.address}
        </p>
      ) : null}
      <dl className="d-facts">
        {fact("Date", fmtDate(d.date))}
        {fact("Weight", d.weightLbs + " lbs")}
        {fact("Foods", foods + (foods === 1 ? " kind" : " kinds"))}
      </dl>
      <ul className="d-items">
        {items.map((it, i) => (
          <li key={i}>
            <span>{it.name}</span>
            {it.qty ? <span className="d-qty">{it.qty}</span> : null}
          </li>
        ))}
      </ul>
      {d.crew ? (
        <p className="d-crew">
          <b>Team: </b>
          {d.crew}
        </p>
      ) : null}
      {d.notes ? <p className="d-notes">{d.notes}</p> : null}
      <TempBlock temps={d.temps} />
    </div>
  );
}
