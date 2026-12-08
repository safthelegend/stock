"use client";

import {
  errMessage,
  fmtTime,
  initials,
  photoCount,
  type Delivery,
  type DeliveryData,
} from "@/lib/portal/deliveries";
import type { Waiting } from "@/lib/portal/review";
import { useRef, useState } from "react";
import DeliveryDetails from "./DeliveryDetails";
import DeliveryFields, { type FieldsHandle } from "./DeliveryFields";
import { StatusPill } from "./ui";
import { ReviewMessage, useReviewAction } from "./useReviewAction";

function askVerify(email?: string) {
  return confirm(
    "Verify " +
      (email || "this account") +
      "?\n\nThey become a member. Their deliveries move into review and show on the public delivery log as waiting.",
  );
}

export interface CardActions {
  setStatus(d: Delivery, s: Delivery["status"]): Promise<void>;
  verify(uid: string): Promise<void>;
  rejectAccount(uid: string): Promise<void>;
  askReject(uid: string, email?: string): boolean;
  remove(d: Delivery): Promise<void>;
  setFlag(d: Delivery, field: "photoPublic" | "tempsPublic", on: boolean): Promise<void>;
  saveEdit(d: Delivery, data: DeliveryData): Promise<void>;
  loadPhotos(d: Delivery): Promise<string[]>;
  photosOf(id: string): string[] | undefined;
  draftOf(d: Delivery): string;
  setDraft(id: string, v: string): void;
  edit(id: string | null): void;
}

export function PersonRow({
  p,
  verify,
  rejectAccount,
  askReject,
}: {
  p: Waiting;
  verify: (uid: string) => Promise<void>;
  rejectAccount: (uid: string) => Promise<void>;
  askReject: (uid: string, email?: string) => boolean;
}) {
  const { busy, msg, run } = useReviewAction();
  const bits = [p.email];
  if (p.createdAt && p.createdAt.toDate) bits.push("joined " + fmtTime(p.createdAt));
  bits.push(p.deliveries === 1 ? "1 delivery logged" : p.deliveries + " deliveries logged");
  return (
    <li className="newm-row">
      <span className="avatar" aria-hidden="true">
        {initials({ displayName: p.name, email: p.email })}
      </span>
      <div className="newm-who">
        <b>{p.name || p.email || "Unnamed account"}</b>
        <span>{bits.join(" · ")}</span>
      </div>
      <div className="newm-acts">
        <button
          type="button"
          className="btn-sm solid"
          disabled={busy}
          onClick={() => {
            if (askVerify(p.email)) run(() => verify(p.uid), "Verified.");
          }}
        >
          Verify
        </button>
        <button
          type="button"
          className="btn-sm danger"
          disabled={busy}
          onClick={() => {
            if (askReject(p.uid, p.email)) run(() => rejectAccount(p.uid), "Rejected.");
          }}
        >
          Reject
        </button>
      </div>
      <ReviewMessage msg={msg} />
    </li>
  );
}

function PhotoBlock({ d, a }: { d: Delivery; a: CardActions }) {
  const n = photoCount(d);
  const [urls, setUrls] = useState<string[] | undefined>(() => a.photosOf(d.id));
  const [state, setState] = useState<"idle" | "loading" | "missing" | "error">("idle");
  if (!n) return <p className="p-muted d-nophoto">No photo attached.</p>;
  /* Photos load on request, not with the list, so opening Review doesn't
     download every photo ever taken. */
  async function load() {
    setState("loading");
    try {
      const got = await a.loadPhotos(d);
      if (!got.length) {
        setState("missing");
        return;
      }
      setUrls(got);
    } catch {
      setState("error");
    }
  }
  const label =
    state === "loading"
      ? n === 1
        ? "Loading photo…"
        : "Loading photos…"
      : state === "missing"
        ? n === 1
          ? "Photo is missing"
          : "Photos are missing"
        : state === "error"
          ? "Couldn't load. Try again"
          : n === 1
            ? "Show photo"
            : "Show " + n + " photos";
  return (
    <div className="d-photo">
      {urls ? (
        urls.map((url, i) => (
          <img key={i} src={url} alt={"Photo " + (i + 1) + " of delivery from " + d.fromSchool} />
        ))
      ) : (
        <button
          type="button"
          className="p-link"
          disabled={state === "loading" || state === "missing"}
          onClick={load}
        >
          {label}
        </button>
      )}
    </div>
  );
}

export function ViewCard({
  d,
  a,
  held,
  gone,
}: {
  d: Delivery;
  a: CardActions;
  held: boolean;
  gone: boolean;
}) {
  const { busy, msg, run } = useReviewAction();
  const note = a.draftOf(d);
  const btn = (label: string, cls: string, fn: () => void) => (
    <button key={label} type="button" className={"btn-sm " + cls} disabled={busy} onClick={fn}>
      {label}
    </button>
  );
  /* An unverified account's delivery can be rejected or deleted, but not
     accepted until the account is verified. */
  const acts: React.ReactNode[] = [];
  if (held) {
    acts.push(
      btn("Verify account", "solid", () => {
        if (askVerify(d.memberEmail)) run(() => a.verify(d.memberUid), "Verified.");
      }),
    );
    if (!gone)
      acts.push(
        btn("Reject account", "danger", () => {
          if (a.askReject(d.memberUid, d.memberEmail))
            run(() => a.rejectAccount(d.memberUid), "Account rejected.");
        }),
      );
  } else if (d.status !== "accepted")
    acts.push(btn("Accept", "solid", () => run(() => a.setStatus(d, "accepted"), "Accepted.")));
  if (d.status !== "rejected")
    acts.push(
      btn("Reject", "danger", () => {
        if (!note.trim() && !confirm("Reject without a note? The member won't know why.")) return;
        run(() => a.setStatus(d, "rejected"), "Rejected.");
      }),
    );
  if (d.status !== "pending")
    acts.push(
      btn("Move back to waiting", "", () =>
        run(() => a.setStatus(d, "pending"), "Moved back to waiting."),
      ),
    );
  acts.push(btn("Edit details", "", () => a.edit(d.id)));
  acts.push(
    btn("Delete", "quiet", () => {
      if (!confirm("Delete this delivery and its photos for good? This can't be undone.")) return;
      run(() => a.remove(d), "Deleted.");
    }),
  );

  const reviewed = d.reviewedBy
    ? " · reviewed by " + d.reviewedBy + " " + fmtTime(d.reviewedAt)
    : "";
  const many = photoCount(d) > 1;
  return (
    <article className="d-card d-admin">
      <header className="d-head">
        <StatusPill status={d.status} />
        {held ? (
          <span className="d-status s-held">
            {gone ? "Rejected account" : "Unverified account"}
          </span>
        ) : null}
        <span className="p-muted">
          {d.memberEmail + ", logged " + fmtTime(d.createdAt) + reviewed}
        </span>
      </header>
      {held ? (
        <p className="d-held-note">
          {gone
            ? "An admin rejected this account, so it can't log deliveries and this one is off the public log. Verify the account if that was a mistake."
            : "This account isn't verified yet, so the delivery is off the public log. Verify the account to accept it, or reject it if it isn't one of ours."}
        </p>
      ) : null}
      <div className="d-split">
        <DeliveryDetails d={d} />
        <PhotoBlock d={d} a={a} />
      </div>
      {/* Whether the photos go on the public delivery log once the delivery
          is accepted. On unless an admin turns it off. */}
      {d.hasPhoto ? (
        <label className="d-pubphoto">
          <input
            type="checkbox"
            checked={d.photoPublic !== false}
            disabled={busy}
            onChange={(e) => {
              const on = e.currentTarget.checked;
              run(
                () => a.setFlag(d, "photoPublic", on),
                on
                  ? "The photos will show on the public log once accepted."
                  : "The photos stay private.",
              );
            }}
          />
          <span>
            <b>
              {many ? "Show these photos on the public log" : "Show this photo on the public log"}
            </b>
            {" once it's accepted. Turn this off if " +
              (many ? "any of them shows" : "it shows") +
              " a person or anything private."}
          </span>
        </label>
      ) : null}
      {/* Temperature logs are private until an admin publishes one here. Then
          its public log entry gets the readings too (syncPublicLog). */}
      {!d.temps || !d.temps.length ? (
        <p className="p-muted d-notemps">No temperature log.</p>
      ) : (
        <label className="d-pubphoto">
          <input
            type="checkbox"
            checked={!!d.tempsPublic}
            disabled={busy}
            onChange={(e) => {
              const on = e.currentTarget.checked;
              run(
                () => a.setFlag(d, "tempsPublic", on),
                on
                  ? "The temperature log is on the public delivery log."
                  : "The temperature log is private again.",
              );
            }}
          />
          <span>
            <b>Show the temperature log on the public log</b>
            {" (" + d.temps.length + " readings). Off until you turn it on."}
          </span>
        </label>
      )}
      <textarea
        rows={2}
        maxLength={1000}
        placeholder="Note for the member (optional). Say why if you reject."
        aria-label="Note for the member"
        value={note}
        onChange={(e) => a.setDraft(d.id, e.target.value)}
      />
      <div className="p-actions">{acts}</div>
      <ReviewMessage msg={msg} />
    </article>
  );
}

/* If someone else changes a delivery while you're editing it, your open form
   is kept rather than wiped (the fields read their values once). */
export function EditCard({ d, a }: { d: Delivery; a: CardActions }) {
  const { busy, msg, setMsg, run } = useReviewAction();
  const fields = useRef<FieldsHandle>(null);
  const [initial] = useState(d);
  async function save() {
    let data: DeliveryData;
    try {
      data = fields.current!.read();
    } catch (err) {
      setMsg({ text: errMessage(err), kind: "err" });
      return;
    }
    if (await run(() => a.saveEdit(d, data), "Saved.")) a.edit(null);
  }
  return (
    <article className="d-card d-admin is-editing" data-id={d.id}>
      <header className="d-head">
        <b>Editing</b>
        <span className="p-muted">{"Logged by " + d.memberEmail}</span>
      </header>
      <div>
        <DeliveryFields ref={fields} values={initial} />
      </div>
      <div className="p-actions">
        <button type="button" className="btn-sm solid" disabled={busy} onClick={save}>
          Save changes
        </button>
        <button type="button" className="btn-sm" disabled={busy} onClick={() => a.edit(null)}>
          Cancel
        </button>
      </div>
      <ReviewMessage msg={msg} />
    </article>
  );
}
