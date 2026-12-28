"use client";

import TempChart from "@/components/site/TempChart";
import { findDropoff, siteLabel } from "@/lib/data/dropoffs";
import { fmtDate, photoCount, type Delivery } from "@/lib/portal/deliveries";
import { describe, SAFE_MAX_F, summary } from "@/lib/stb/tempchart";
import type { ReactNode } from "react";
import { PortalIcon } from "./ui";

/* One delivery, in two parts: a summary row that opens and closes it, and
   the rest of what was logged. Used by My deliveries and Review. */

/* An admin's own delivery is on the page twice, once per list, so ids say which. */
export type ListName = "mine" | "review";
export const summaryId = (list: ListName, id: string) => list + "-sum-" + id;
export const detailsId = (list: ListName, id: string) => list + "-det-" + id;

const shortSite = (site: string) => siteLabel(site).replace(/^Community Fridge – /, "");

/** The row: route, box and numbers, plus anything worth opening it for. */
export function DeliverySummary({
  list,
  d,
  open,
  onToggle,
  pills,
  by,
}: {
  list: ListName;
  d: Delivery;
  open: boolean;
  onToggle: () => void;
  pills?: ReactNode;
  /** who logged it, where that isn't always the same person */
  by?: string;
}) {
  const foods = (d.items || []).length,
    photos = photoCount(d),
    temps = summary(d.temps);
  return (
    <h3 className="d-sum">
      <button
        type="button"
        id={summaryId(list, d.id)}
        aria-expanded={open}
        aria-controls={open ? detailsId(list, d.id) : undefined}
        onClick={onToggle}
      >
        {/* Most trips are the same few again and again, so the weight, which
            tells them apart, gets its own tile. */}
        <span className="d-tile">
          <span className="d-tile-n">{d.weightLbs}</span> <span className="d-tile-u">lbs</span>
        </span>
        <span className="d-sum-main">
          <span className="d-route">
            {d.fromSchool}
            <span className="d-arrow">
              <span aria-hidden="true"> → </span>
              <span className="vh"> to </span>
            </span>
            {shortSite(d.toSite)}
          </span>
          <span className="d-sum-facts">
            <span>{fmtDate(d.date)}</span>
            <span>{foods + (foods === 1 ? " food" : " foods")}</span>
            {by ? <span className="d-sum-by">{by}</span> : null}
            {d.boxId ? <span className="d-tag">{d.boxId}</span> : null}
          </span>
        </span>
        <span className="d-sum-side">
          {temps?.over ? <span className="d-flag is-warm">Ran warm</span> : null}
          <span className="d-flag">
            <PortalIcon name="camera" />
            {photos ? photos + (photos === 1 ? " photo" : " photos") : "No photo"}
          </span>
          {pills}
        </span>
        <span className="d-sum-chev">
          <PortalIcon name="chevron" />
        </span>
      </button>
    </h3>
  );
}

/* The delivery's temperature log, if the box sensor recorded one. */
function TempBlock({ temps }: { temps: Delivery["temps"] }) {
  const s = summary(temps);
  if (!s) return null;
  return (
    <section className="d-panel d-temps">
      <div className="d-temps-head">
        <h4>Temperature</h4>
        <span className={s.over ? "d-temps-warm" : "p-muted"}>
          {s.over
            ? s.over + " of " + s.count + " readings above " + SAFE_MAX_F + "°F"
            : "Stayed at or below " + SAFE_MAX_F + "°F"}
        </span>
      </div>
      <TempChart readings={temps} />
      <p className="p-muted">{describe(temps)}</p>
    </section>
  );
}

export default function DeliveryDetails({ d }: { d: Delivery }) {
  const drop = findDropoff(d.toSite);
  const items = d.items || [];
  return (
    <div className="d-body">
      <section className="d-panel">
        <h4>Trip</h4>
        <ol className="d-stops">
          <li>
            <span className="d-stop-dot">
              <PortalIcon name="school" />
            </span>
            <b>{d.fromSchool}</b>
          </li>
          <li>
            <span className="d-stop-dot is-end">
              <PortalIcon name="pin" />
            </span>
            <b>{shortSite(d.toSite)}</b>
            {drop ? <span>{drop.address}</span> : null}
          </li>
        </ol>
        {d.crew ? (
          <p className="d-extra">
            <b>Team</b>
            {d.crew}
          </p>
        ) : null}
        {d.notes ? (
          <p className="d-extra">
            <b>Notes</b>
            {d.notes}
          </p>
        ) : null}
      </section>
      <section className="d-panel">
        <h4>Food items</h4>
        <ul className="d-items">
          {items.map((it, i) => (
            <li key={i}>
              <span>{it.name}</span>
              {it.qty ? <span className="d-qty">{it.qty}</span> : null}
            </li>
          ))}
        </ul>
      </section>
      <TempBlock temps={d.temps} />
    </div>
  );
}
