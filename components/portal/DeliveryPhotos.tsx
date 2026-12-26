"use client";

import { fmtDate, photoCount, photoDocId, type Delivery } from "@/lib/portal/deliveries";
import { doc, getDoc, type Firestore } from "firebase/firestore";
import { useCallback, useEffect, useRef, useState } from "react";
import { PortalIcon } from "./ui";

export type LoadPhotos = (d: Delivery) => Promise<string[]>;

/** Reads a delivery's photos, once each for as long as the caller is mounted. */
export function usePhotoLoader(db: Firestore): LoadPhotos {
  const cache = useRef(new Map<string, Promise<string[]>>());
  return useCallback(
    (d) => {
      const had = cache.current.get(d.id);
      if (had) return had;
      const got = Promise.all(
        Array.from({ length: photoCount(d) }, (_, i) =>
          getDoc(doc(db, "deliveryPhotos", photoDocId(d.id, i))),
        ),
      ).then((snaps) =>
        snaps.filter((snap) => snap.exists()).map((snap) => snap.data()!.dataUrl as string),
      );
      cache.current.set(d.id, got);
      got.catch(() => cache.current.delete(d.id)); // so it can be tried again
      return got;
    },
    [db],
  );
}

/** An open delivery's photos. They load when it's opened, never with the
    list, so the list doesn't download every photo ever taken. */
export default function DeliveryPhotos({ d, load }: { d: Delivery; load: LoadPhotos }) {
  const count = photoCount(d);
  const [urls, setUrls] = useState<string[] | "failed" | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [shown, setShown] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!count) return;
    let on = true;
    load(d).then(
      (got) => on && setUrls(got),
      (err) => {
        console.error(err);
        if (on) setUrls("failed");
      },
    );
    return () => {
      on = false;
    };
    // The photos never change once a delivery is saved, so only its id matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d.id, count, load, attempt]);

  if (!count) return null;
  if (urls === "failed")
    return (
      <p className="p-muted d-panel">
        The photos didn&apos;t load.{" "}
        <button
          type="button"
          className="p-link"
          onClick={() => {
            setUrls(null);
            setAttempt((n) => n + 1);
          }}
        >
          Try again
        </button>
      </p>
    );
  if (urls && !urls.length) return <p className="p-muted d-panel">The photos are missing.</p>;

  const step = (by: number) => {
    if (urls) setShown((shown + by + urls.length) % urls.length);
  };
  const alt = (i: number) => "Photo " + (i + 1) + " of the delivery from " + d.fromSchool;
  return (
    <div className={"d-photo" + (count > 1 ? " is-many" : "")}>
      {urls
        ? urls.map((url, i) => (
            <button
              key={i}
              type="button"
              className="d-thumb"
              aria-label={"Enlarge photo " + (i + 1) + " of " + urls.length}
              onClick={() => {
                setShown(i);
                dialog.current?.showModal();
              }}
            >
              <img src={url} alt={alt(i)} />
            </button>
          ))
        : Array.from({ length: count }, (_, i) => (
            <span key={i} className="d-thumb is-loading" aria-hidden="true" />
          ))}
      {urls ? (
        <dialog
          ref={dialog}
          className="d-zoom"
          aria-label={"Photos of the delivery from " + d.fromSchool}
          onClick={(e) => {
            if (e.target === e.currentTarget) e.currentTarget.close();
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") step(1);
            else if (e.key === "ArrowLeft") step(-1);
          }}
        >
          <div className="d-zoom-bar">
            <p>
              <b>{d.weightLbs + " lbs, " + fmtDate(d.date)}</b>
              <span>{d.fromSchool}</span>
            </p>
            {urls.length > 1 ? (
              <span className="d-zoom-n" role="status">
                {shown + 1 + " of " + urls.length}
              </span>
            ) : null}
            <button
              type="button"
              className="d-zoom-btn"
              aria-label="Close"
              onClick={() => dialog.current?.close()}
            >
              <PortalIcon name="x" />
            </button>
          </div>
          {/* A press beside the photo closes it, like a press on the backdrop. */}
          <div
            className="d-zoom-stage"
            onClick={(e) => {
              if (e.target === e.currentTarget) dialog.current?.close();
            }}
          >
            <img src={urls[shown]} alt={alt(shown)} />
            {urls.length > 1 ? (
              <>
                <button
                  type="button"
                  className="d-zoom-btn is-prev"
                  aria-label="Previous photo"
                  onClick={() => step(-1)}
                >
                  <PortalIcon name="chevron" />
                </button>
                <button
                  type="button"
                  className="d-zoom-btn is-next"
                  aria-label="Next photo"
                  onClick={() => step(1)}
                >
                  <PortalIcon name="chevron" />
                </button>
              </>
            ) : null}
          </div>
          {urls.length > 1 ? (
            <div className="d-zoom-strip">
              {urls.map((url, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={"Photo " + (i + 1)}
                  aria-current={i === shown}
                  onClick={() => setShown(i)}
                >
                  <img src={url} alt="" />
                </button>
              ))}
            </div>
          ) : null}
        </dialog>
      ) : (
        <span className="vh" role="status">
          Loading photos…
        </span>
      )}
    </div>
  );
}
