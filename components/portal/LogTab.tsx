"use client";

import {
  compressImage,
  errCode,
  errMessage,
  MAX_PHOTOS,
  newBoxId,
  photoCount,
  photoDocId,
  publicEntry,
  type Delivery,
  type DeliveryData,
  type PortalContext,
} from "@/lib/portal/deliveries";
import { collection, doc, serverTimestamp, setDoc, writeBatch } from "firebase/firestore";
import { describe, type TempReading } from "@/lib/stb/tempchart";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import DeliveryFields, { type FieldsHandle, type FieldValues } from "./DeliveryFields";
import type { LoadPhotos } from "./DeliveryPhotos";
import TempRecorder, { savedBoxId, type RecorderHandle } from "./TempRecorder";
import { EMPTY_STATUS_MESSAGE, PortalIcon, type StatusMessage } from "./ui";

/* "Log a delivery" (members.js: the form, photos, save). */

/* The photos picked so far, in the order they were picked: data is the
   compressed data URL, or null while it's still shrinking. */
interface Photo {
  key: number;
  file?: File;
  data: string | null;
}
let photoKey = 0;

export interface LogHandle {
  /** Fills the form from a rejected delivery, to fix and log again. */
  redo(d: Delivery): void;
}
/** The rejected delivery being fixed. */
interface Redo {
  boxId: string;
  note: string;
  values: FieldValues;
  temps: TempReading[];
}

export default function LogTab({
  context,
  hidden,
  onSeeMine,
  onDirections,
  loadPhotos,
  ref,
}: {
  context: PortalContext;
  hidden: boolean;
  onSeeMine: () => void;
  onDirections: (trip: { from: string; to: string }) => void;
  loadPhotos: LoadPhotos;
  ref?: Ref<LogHandle>;
}) {
  /* Each fresh form gets a new box ID straight away, so the member can write
     it on the box label before they save. If a temperature recording was
     left running (the page was closed mid-delivery), its box ID is kept. */
  const [boxId, setBoxId] = useState(() => savedBoxId() || newBoxId());
  const [redo, setRedo] = useState<Redo | null>(null);
  const [formKey, setFormKey] = useState(0); // a new one gives empty fields
  const fields = useRef<FieldsHandle>(null);
  const temp = useRef<RecorderHandle>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const [photos, setPhotosState] = useState<Photo[]>([]);
  const photosRef = useRef<Photo[]>([]);
  const setPhotos = (p: Photo[]) => {
    photosRef.current = p;
    setPhotosState(p);
  };
  const photoSeq = useRef(0); // bumps on every clear; shrinks from before it are ignored
  const [msg, setMsg] = useState<StatusMessage>(EMPTY_STATUS_MESSAGE);
  const say = (text: string, kind?: StatusMessage["kind"]) =>
    setMsg({ text: text || "", kind: kind || "" });
  const [saving, setSaving] = useState(false);
  const [over, setOver] = useState(false);
  const [saved, setSaved] = useState<{ boxId: string; held: boolean; n: number } | null>(null);
  const savedEl = useRef<HTMLDivElement>(null);
  const ctxRef = useRef(context);
  useEffect(() => {
    ctxRef.current = context;
  }, [context]);

  const busy = photos.some((p) => !p.data);

  function resetForm() {
    setRedo(null);
    setFormKey((k) => k + 1);
    setBoxId(savedBoxId() || newBoxId());
    photoSeq.current++;
    setPhotos([]);
    if (photoInput.current) photoInput.current.value = "";
  }

  /* The same box, so it keeps its ID (it's on the label), and what was logged
     comes along, photos and temperatures included. Only the status starts over. */
  async function startRedo(d: Delivery) {
    setSaved(null);
    if (savedBoxId()) {
      say("Save or discard the temperature recording below first, then fix that delivery.", "err");
      return;
    }
    if (
      fields.current?.started() &&
      !confirm("Replace what you've filled in with the rejected delivery?")
    )
      return;
    resetForm();
    say("");
    const id = d.boxId || newBoxId();
    setBoxId(id);
    setRedo({
      boxId: id,
      note: d.reviewNote || "",
      temps: d.temps || [],
      values: {
        date: d.date,
        weightLbs: d.weightLbs,
        notes: d.notes,
        crew: d.crew,
        fromSchool: d.fromSchool,
        toSite: d.toSite,
        items: d.items,
      },
    });
    /* Empty slots hold the photos' places while they load, and Save waits for
       them, so the delivery can't go out without its photos. */
    const slots: Photo[] = Array.from({ length: photoCount(d) }, () => ({
      key: ++photoKey,
      data: null,
    }));
    if (!slots.length) return;
    setPhotos(slots);
    const ticket = photoSeq.current;
    let got: string[] = [];
    try {
      got = await loadPhotos(d);
    } catch (err) {
      console.error(err);
    }
    if (ticket !== photoSeq.current) return;
    setPhotos(
      photosRef.current.flatMap((p) => {
        const at = slots.findIndex((slot) => slot.key === p.key);
        if (at < 0) return [p];
        return got[at] ? [{ key: p.key, data: got[at] }] : [];
      }),
    );
    if (got.length < slots.length)
      say("Some photos from last time didn't load. Add them again if you have them.", "err");
  }
  useImperativeHandle(ref, () => ({ redo: startRedo }));

  // Shrinks each picked file in turn (one at a time keeps phones from running out of memory).
  async function takePhotos(list: FileList | null | undefined) {
    const files = Array.from(list || []); // copied first: clearing the input empties its file list
    if (photoInput.current) photoInput.current.value = ""; // so picking the same file again still counts as a change
    if (!files.length) return;
    const room = MAX_PHOTOS - photosRef.current.length;
    if (files.length > room)
      say(
        room
          ? "Only " +
              MAX_PHOTOS +
              " photos per delivery, so just the first " +
              room +
              " were added."
          : "That's already " + MAX_PHOTOS + " photos, the most per delivery.",
        "err",
      );
    else say("");
    const slots: Photo[] = files
      .slice(0, Math.max(0, room))
      .map((file) => ({ key: ++photoKey, file, data: null }));
    if (!slots.length) return;
    setPhotos([...photosRef.current, ...slots]);
    const ticket = photoSeq.current;
    for (const slot of slots) {
      try {
        const data = await compressImage(slot.file!);
        if (ticket !== photoSeq.current) return;
        setPhotos(photosRef.current.map((p) => (p.key === slot.key ? { key: p.key, data } : p)));
      } catch (err) {
        if (ticket !== photoSeq.current) return;
        setPhotos(photosRef.current.filter((p) => p.key !== slot.key));
        say(errMessage(err), "err");
      }
    }
  }

  function removePhoto(key: number) {
    setPhotos(photosRef.current.filter((p) => p.key !== key));
    say("");
    photoInput.current?.focus();
  }

  /* After a save the form is fresh again (with a new box ID), so the note
     saying it worked sits above the form, where the member will look. */
  useEffect(() => {
    if (saved) savedEl.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [saved]);

  const redoEl = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (redo) {
      redoEl.current?.focus({ preventScroll: true });
      redoEl.current?.scrollIntoView({ block: "start" });
    }
  }, [redo]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const c = ctxRef.current;
    if (!c) return;
    if (photosRef.current.some((p) => !p.data)) {
      say("One moment, a photo isn't ready yet.");
      return;
    }
    let data: DeliveryData;
    try {
      data = fields.current!.read();
    } catch (err) {
      say(errMessage(err), "err");
      return;
    }
    const temps = redo?.temps.length ? redo.temps : temp.current ? temp.current.readings() : []; // also stops a recording that's still running
    const pics = photosRef.current.map((p) => p.data as string);

    const { db, user } = c;
    setSaved(null);
    setSaving(true);
    say("Saving…");
    try {
      /* doc(collection(...)) with no id makes a new document reference with
         a random id, without writing anything yet. We need that id first so
         the photo documents can share it. */
      const ref = doc(collection(db, "deliveries"));
      /* A batch writes the delivery and its photos together: all land or
         none do, so there's never a delivery pointing at a photo that failed. */
      const batch = writeBatch(db);
      batch.set(ref, {
        ...data, // date, boxId, fromSchool, toSite, weightLbs, items, notes, crew
        memberUid: user.uid,
        memberEmail: user.email,
        temps, // the box sensor's readings between Start and Stop
        hasPhoto: pics.length > 0,
        photoCount: pics.length,
        status: "pending",
        reviewNote: "",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      pics.forEach((dataUrl, i) => {
        batch.set(doc(db, "deliveryPhotos", photoDocId(ref.id, i)), {
          memberUid: user.uid,
          dataUrl,
        });
      });
      await batch.commit();
      /* The public log gets a trimmed copy: no names, notes or photo. See
         firestore.rules, publicLog. It's written on its own, after the
         delivery, so a problem here never loses the delivery; an admin's
         portal fills in any entry that's missing. Not for unverified
         accounts: theirs go on once an admin verifies them (ReviewTab). */
      const pubRef = doc(db, "publicLog", ref.id);
      const pubEntry = publicEntry({ ...data, status: "pending" })!;
      if (c.verified)
        setDoc(pubRef, pubEntry)
          // Until the live Firestore rules accept the school and borough, write it without.
          .catch((err) => {
            if (errCode(err) === "permission-denied" && (pubEntry.region || pubEntry.school))
              return setDoc(pubRef, publicEntry({ ...data, status: "pending" }, false)!);
            throw err;
          })
          .catch((err) => console.warn("Public log entry not written yet:", errCode(err) || err));
      temp.current?.finish();
      resetForm();
      say("");
      setSaved((previous) => ({ boxId: data.boxId, held: !c.verified, n: (previous?.n || 0) + 1 }));
    } catch (err) {
      console.error(err);
      say(
        errCode(err) === "permission-denied"
          ? !c.verified
            ? "The database refused this. It isn't taking deliveries from unverified accounts yet, so ask an admin to verify you."
            : "The database refused this. Your account may not be a member yet, or a field is over its limit."
          : "Couldn't save. Check your connection and try again. Nothing was sent.",
        "err",
      );
    } finally {
      setSaving(false);
    }
  }

  const dropEvents = {
    onDragEnter: (e: React.DragEvent) => {
      e.preventDefault();
      setOver(true);
    },
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      setOver(true);
    },
    onDragLeave: () => setOver(false),
    onDrop: (e: React.DragEvent) => {
      setOver(false);
      e.preventDefault();
      if (e.dataTransfer) takePhotos(e.dataTransfer.files);
    },
  };

  return (
    <section id="tab-log" role="tabpanel" aria-labelledby="t-log" hidden={hidden}>
      <div id="savedNote" className="saved" role="status" hidden={!saved} ref={savedEl}>
        {saved ? (
          <>
            <PortalIcon name="check" cls="saved-ico" />
            <div className="saved-text">
              <b>{"Saved box " + saved.boxId}</b>
              <span>
                {saved.held
                  ? "It's on hold until an admin verifies your account."
                  : "It's waiting for review."}
              </span>
            </div>
            <button type="button" className="btn-sm" onClick={onSeeMine}>
              See it
            </button>
          </>
        ) : null}
      </div>
      {redo ? (
        <div className="saved redo" tabIndex={-1} ref={redoEl}>
          <div className="saved-text">
            <b>{"Fixing box " + redo.boxId}</b>
            <span>
              {(redo.note ? "The reviewer said: " + redo.note + " " : "") +
                "Save to send it for review again."}
            </span>
          </div>
          <button type="button" className="btn-sm" onClick={resetForm}>
            Start a new one instead
          </button>
        </div>
      ) : null}
      <div className="p-card p-formcard">
        <form id="deliveryForm" className="p-form d-form" noValidate onSubmit={submit}>
          {/* Sections 1 to 3 (box, trip, contents). */}
          <div id="deliveryFields">
            <DeliveryFields
              key={formKey + boxId}
              ref={fields}
              values={{ ...redo?.values, boxId }}
              onDirections={onDirections}
            />
          </div>

          <section className="f-sec">
            <header className="f-sec-head">
              <span className="f-num">4</span>
              <div>
                <h3>
                  Temperature <span className="p-opt">optional</span>
                </h3>
                <p>Record the box sensor from pickup to drop-off.</p>
              </div>
            </header>
            <div className="f-body">
              {redo?.temps.length ? (
                <p className="p-muted">{"Kept from last time: " + describe(redo.temps)}</p>
              ) : (
                <TempRecorder ref={temp} db={context.db} boxId={boxId} />
              )}
            </div>
          </section>

          <section className="f-sec">
            <header className="f-sec-head">
              <span className="f-num">5</span>
              <div>
                <h3>
                  Photos <span className="p-opt">optional, up to 4</span>
                </h3>
                <p>
                  Food only, never people. They go on the public log once the delivery is accepted.
                </p>
              </div>
            </header>
            <div className="f-body">
              <input
                ref={photoInput}
                type="file"
                id="photo"
                className="vh-file"
                accept="image/*"
                multiple
                onChange={(e) => takePhotos(e.currentTarget.files)}
              />
              <label
                htmlFor="photo"
                id="photoDrop"
                className={"drop" + (over ? " is-over" : "")}
                hidden={photos.length >= MAX_PHOTOS}
                {...dropEvents}
              >
                <span className="drop-ico" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    width="22"
                    height="22"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 8.5A2.5 2.5 0 0 1 5.5 6H7l1.5-2h7L17 6h1.5A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-9Z" />
                    <circle cx="12" cy="13" r="3.5" />
                  </svg>
                </span>
                <span className="drop-text">
                  <b id="photoDropTitle">{photos.length ? "Add another photo" : "Add photos"}</b>
                  {photos.length ? (
                    <span id="photoDropHint">{MAX_PHOTOS - photos.length + " more allowed"}</span>
                  ) : null}
                </span>
              </label>
              <div id="photoPreview" className="p-previews" hidden={!photos.length}>
                {photos.map((p, i) =>
                  !p.data ? (
                    <div key={p.key} className="p-preview">
                      <div className="p-preview-text">
                        <b>{p.file ? "Shrinking photo…" : "Loading photo…"}</b>
                      </div>
                    </div>
                  ) : (
                    <div key={p.key} className="p-preview">
                      {}
                      <img src={p.data} alt={"Photo " + (i + 1) + " you're about to attach"} />
                      <div className="p-preview-text">
                        <b>{"Photo " + (i + 1)}</b>
                      </div>
                      <button
                        type="button"
                        className="btn-sm quiet"
                        onClick={() => removePhoto(p.key)}
                      >
                        <PortalIcon name="x" />
                        Remove
                      </button>
                    </div>
                  ),
                )}
              </div>
            </div>
          </section>

          <div className="f-submit">
            <button
              type="submit"
              id="deliverySubmit"
              className="btn-sm solid btn-lg"
              disabled={saving || busy}
            >
              Save delivery
            </button>
          </div>
          <p
            id="deliveryMsg"
            className={"p-msg" + (msg.kind ? " is-" + msg.kind : "")}
            role="status"
            aria-live="polite"
          >
            {msg.text}
          </p>
        </form>
      </div>

      <aside className="log-aside" aria-label="Tips for logging">
        <div className="aside-card">
          <h2>Food safety checklist</h2>
          <ul className="checks">
            <li>Only sealed, unopened food</li>
            <li>An ice pack in the box, so it stays at 41°F or colder</li>
            <li>The box ID written on the label</li>
            <li>The whole box weighed before drop-off</li>
          </ul>
        </div>
        <div className="aside-card aside-quiet">
          <h2>Made a mistake?</h2>
          <p>
            Ask an admin to change a saved delivery. If one is rejected, fix it from My deliveries.
          </p>
        </div>
      </aside>
    </section>
  );
}
