"use client";

import {
  errMessage,
  fmtTime,
  initials,
  photoCount,
  type Delivery,
  type DeliveryData,
} from "@/lib/portal/deliveries";
import { publicLogState, type Waiting } from "@/lib/portal/review";
import { useEffect, useRef, useState } from "react";
import DeliveryDetails, { DeliverySummary, detailsId } from "./DeliveryDetails";
import DeliveryFields, { type FieldsHandle } from "./DeliveryFields";
import DeliveryPhotos, { type LoadPhotos } from "./DeliveryPhotos";
import { Fold, PortalIcon, StatusPill } from "./ui";
import { ReviewMessage, useReviewAction } from "./useReviewAction";

export interface CardActions {
  /** Accept, reject or put back: the list moves on and says what happened. */
  decide(d: Delivery, s: Delivery["status"]): void;
  verify(uid: string, name: string): void;
  rejectAccount(uid: string, name: string): void;
  remove(d: Delivery): void;
  setFlag(d: Delivery, field: "photoPublic" | "tempsPublic", on: boolean): Promise<void>;
  saveEdit(d: Delivery, data: DeliveryData): Promise<void>;
  loadPhotos: LoadPhotos;
  draftOf(d: Delivery): string;
  setDraft(id: string, v: string): void;
  edit(id: string): void;
  closeEdit(id: string): void;
  toggle(id: string): void;
}

/** A list of accounts, folded up until it's wanted. */
export function AccountsBox({
  id,
  title,
  people,
  saving,
  a,
  alert,
}: {
  id: string;
  title: string;
  people: Waiting[];
  saving: string[];
  a: Pick<CardActions, "verify" | "rejectAccount">;
  /** these are waiting for an admin */
  alert?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section id={id} className={"newm" + (open ? " is-open" : "")}>
      <h2>
        <button
          type="button"
          id={id + "Title"}
          aria-expanded={open}
          aria-controls={open ? id + "List" : undefined}
          onClick={() => setOpen(!open)}
        >
          <span>{title}</span>
          <span className={"p-badge" + (alert ? " is-alert" : "")}>{people.length}</span>
          <span className="newm-names">
            {people.map((p) => p.name || p.email || "Unnamed account").join(", ")}
          </span>
          <span className="d-sum-chev">
            <PortalIcon name="chevron" />
          </span>
        </button>
      </h2>
      <Fold open={open}>
        <ul id={id + "List"} className="newm-list">
          {people.map((p) => (
            <PersonRow key={p.uid} p={p} busy={saving.includes(p.uid)} a={a} />
          ))}
        </ul>
      </Fold>
    </section>
  );
}

function PersonRow({
  p,
  busy,
  a,
}: {
  p: Waiting;
  busy: boolean;
  a: Pick<CardActions, "verify" | "rejectAccount">;
}) {
  const name = p.name || p.email || "this account";
  return (
    <li className="newm-row">
      <span className="avatar" aria-hidden="true">
        {initials({ displayName: p.name, email: p.email })}
      </span>
      <div className="newm-who">
        <b>{p.name || p.email || "Unnamed account"}</b>
        {p.name && p.email ? <span>{p.email}</span> : null}
        {p.deliveries ? (
          <span className="newm-n">
            {p.deliveries + (p.deliveries === 1 ? " delivery" : " deliveries") + " on hold"}
          </span>
        ) : null}
      </div>
      <div className="newm-acts">
        {p.rejected ? null : (
          <button
            type="button"
            className="btn-sm quiet newm-no"
            disabled={busy}
            aria-label={"Reject " + name}
            onClick={() => a.rejectAccount(p.uid, name)}
          >
            Reject
          </button>
        )}
        <button
          type="button"
          className="btn-sm solid"
          disabled={busy}
          aria-label={"Verify " + name}
          onClick={() => a.verify(p.uid, name)}
        >
          Verify
        </button>
      </div>
    </li>
  );
}

export function ViewCard({
  d,
  a,
  name,
  open,
  held,
  gone,
  showStatus,
  saving,
}: {
  d: Delivery;
  a: CardActions;
  /** who logged it: their name, or their email if there's no profile */
  name: string;
  open: boolean;
  held: boolean;
  gone: boolean;
  showStatus: boolean;
  saving: boolean;
}) {
  return (
    <article className={"d-card d-admin is-" + d.status + (open ? " is-open" : "")}>
      <DeliverySummary
        list="review"
        d={d}
        open={open}
        onToggle={() => a.toggle(d.id)}
        by={name}
        pills={
          <>
            {showStatus ? <StatusPill status={d.status} /> : null}
            {held ? (
              <span className="d-status s-held">
                {gone ? "Rejected account" : "Unverified account"}
              </span>
            ) : null}
          </>
        }
      />
      <Fold open={open}>
        <OpenCard d={d} a={a} name={name} held={held} gone={gone} saving={saving} />
      </Fold>
    </article>
  );
}

function OpenCard({
  d,
  a,
  name,
  held,
  gone,
  saving,
}: {
  d: Delivery;
  a: CardActions;
  name: string;
  held: boolean;
  gone: boolean;
  saving: boolean;
}) {
  const { busy: flagging, msg, run } = useReviewAction();
  const busy = saving || flagging;
  const note = a.draftOf(d);
  const noteEl = useRef<HTMLTextAreaElement>(null);
  /* Reject with an empty note asks for one first; a second press goes ahead. */
  const [needsNote, setNeedsNote] = useState(false);
  const noNote = needsNote && !note.trim();
  function reject() {
    if (!note.trim() && !needsNote) {
      setNeedsNote(true);
      noteEl.current?.focus();
      return;
    }
    a.decide(d, "rejected");
  }

  const many = photoCount(d) > 1;
  const readings = (d.temps || []).length;
  const pub = publicLogState(d.status, held);
  const noteId = "note-" + d.id;
  return (
    <div className="d-open" id={detailsId("review", d.id)}>
      <div className={"d-split" + (photoCount(d) === 1 ? " has-photo" : "")}>
        <DeliveryDetails d={d} />
        <DeliveryPhotos d={d} load={a.loadPhotos} />
      </div>
      <p className="d-by">
        {"Logged by " +
          d.memberEmail +
          ", " +
          fmtTime(d.createdAt) +
          (d.reviewedBy ? ". Reviewed by " + d.reviewedBy + ", " + fmtTime(d.reviewedAt) : "") +
          "."}
      </p>
      {/* What the public sees. Photos go up once the delivery is accepted,
          unless an admin turns them off; the temperature log only once an
          admin turns it on (syncPublicLog). */}
      <div className="d-public">
        <p className={"d-public-now" + (pub.on ? " is-on" : "")}>
          {pub.text}
          {pub.on ? (
            <>
              {" "}
              <a href="/log" target="_blank" rel="noopener">
                Open the log
              </a>
            </>
          ) : null}
        </p>
        {d.hasPhoto ? (
          <label>
            <input
              type="checkbox"
              checked={d.photoPublic !== false}
              disabled={busy}
              onChange={(e) => {
                const on = e.currentTarget.checked;
                run(() => a.setFlag(d, "photoPublic", on), "Saved.");
              }}
            />
            <span>
              <b>{many ? "Show the photos" : "Show the photo"}</b>
              {(d.status === "accepted" ? "" : " once accepted") + ". Food only, no people."}
            </span>
          </label>
        ) : null}
        {readings ? (
          <label>
            <input
              type="checkbox"
              checked={!!d.tempsPublic}
              disabled={busy}
              onChange={(e) => {
                const on = e.currentTarget.checked;
                run(() => a.setFlag(d, "tempsPublic", on), "Saved.");
              }}
            />
            <span>
              <b>Show the temperature log</b>
              {" (" + readings + (readings === 1 ? " reading)." : " readings).")}
            </span>
          </label>
        ) : null}
        <ReviewMessage msg={msg} />
      </div>
      <div className="p-field">
        <label htmlFor={noteId}>
          Note for the member <span className="p-opt">optional</span>
        </label>
        <textarea
          ref={noteEl}
          id={noteId}
          rows={2}
          maxLength={1000}
          value={note}
          aria-describedby={noNote ? noteId + "-why" : undefined}
          onChange={(e) => a.setDraft(d.id, e.target.value)}
        />
        {noNote ? (
          <p id={noteId + "-why"} className="p-msg is-err">
            Say what to fix, so they can log it again.
          </p>
        ) : null}
      </div>
      {/* An unverified account's delivery can be rejected or deleted, but not
          accepted until the account is verified. */}
      <div className="p-actions">
        {held ? (
          <>
            <button
              type="button"
              className="btn-sm solid"
              disabled={busy}
              onClick={() => a.verify(d.memberUid, name)}
            >
              Verify account
            </button>
            {gone ? null : (
              <button
                type="button"
                className="btn-sm danger"
                disabled={busy}
                onClick={() => a.rejectAccount(d.memberUid, name)}
              >
                Reject account
              </button>
            )}
          </>
        ) : d.status !== "accepted" ? (
          <button
            type="button"
            className="btn-sm solid"
            disabled={busy}
            onClick={() => a.decide(d, "accepted")}
          >
            Accept
          </button>
        ) : null}
        {d.status !== "rejected" ? (
          <button type="button" className="btn-sm danger" disabled={busy} onClick={reject}>
            {noNote ? "Reject without a note" : held ? "Reject delivery" : "Reject"}
          </button>
        ) : null}
        {d.status !== "pending" ? (
          <button
            type="button"
            className="btn-sm"
            disabled={busy}
            onClick={() => a.decide(d, "pending")}
          >
            Move back to waiting
          </button>
        ) : null}
        <button type="button" className="btn-sm" disabled={busy} onClick={() => a.edit(d.id)}>
          Edit details
        </button>
        <button type="button" className="btn-sm quiet" disabled={busy} onClick={() => a.remove(d)}>
          Delete
        </button>
      </div>
    </div>
  );
}

/* If someone else changes a delivery while you're editing it, your open form
   is kept rather than wiped (the fields read their values once). */
export function EditCard({ d, a }: { d: Delivery; a: CardActions }) {
  const { busy, msg, setMsg, run } = useReviewAction();
  const fields = useRef<FieldsHandle>(null);
  const [initial] = useState(d);
  const card = useRef<HTMLElement>(null);
  useEffect(() => {
    card.current?.focus({ preventScroll: true });
    card.current?.scrollIntoView({ block: "start" });
  }, []);
  async function save() {
    let data: DeliveryData;
    try {
      data = fields.current!.read();
    } catch (err) {
      setMsg({ text: errMessage(err), kind: "err" });
      return;
    }
    if (await run(() => a.saveEdit(d, data), "Saved.")) a.closeEdit(d.id);
  }
  return (
    <article
      ref={card}
      className="d-card d-admin is-editing"
      tabIndex={-1}
      aria-label={"Editing box " + (d.boxId || "with no ID")}
    >
      <header className="d-head">
        <b>{"Editing " + (d.boxId || "a delivery with no box ID")}</b>
        <span className="p-muted">{"Logged by " + d.memberEmail}</span>
      </header>
      <div className="p-form d-form">
        <DeliveryFields ref={fields} values={initial} />
      </div>
      <div className="p-actions">
        <button type="button" className="btn-sm solid" disabled={busy} onClick={save}>
          Save changes
        </button>
        <button type="button" className="btn-sm" disabled={busy} onClick={() => a.closeEdit(d.id)}>
          Cancel
        </button>
      </div>
      <ReviewMessage msg={msg} />
    </article>
  );
}
