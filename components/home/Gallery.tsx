"use client";

import { GALLERY, type GalleryPhoto } from "@/lib/data/gallery";
import { isReduced } from "@/lib/stb/motion";
import { useCallback, useEffect, useRef, useState } from "react";

const ROTATE_MS = 15000;

function posFor(j: number, idx: number, n: number) {
  let d = (j - idx + n) % n; // 0 .. n-1 steps to the right
  if (d > n / 2) d -= n; // the shorter way round
  let pos = d === 0 ? 0 : d === 1 ? 1 : d === -1 ? -1 : d > 0 ? 2 : -2;
  if (n === 2 && d !== 0) pos = 1;
  return pos;
}

export default function Gallery({ photos = GALLERY }: { photos?: GalleryPhoto[] }) {
  const n = photos.length;
  const [idx, setIdx] = useState(0);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState<GalleryPhoto | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const dialog = useRef<HTMLDialogElement>(null);
  const x0 = useRef<number | null>(null);

  const goTo = useCallback((i: number) => setIdx(((i % n) + n) % n), [n]);
  const stop = useCallback(() => clearInterval(timer.current), []);
  const schedule = useCallback(() => {
    clearInterval(timer.current);
    if (isReduced() || n < 2) return;
    timer.current = setInterval(() => setIdx((i) => (i + 1) % n), ROTATE_MS);
  }, [n]);

  useEffect(() => {
    // Photos take their places without sliding in; only later moves animate.
    let r2 = 0;
    const r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => setReady(true));
    });
    schedule();
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
      stop();
    };
  }, [schedule, stop]);

  useEffect(() => {
    const d = dialog.current;
    if (open && d && !d.open) d.showModal();
  }, [open]);

  if (!n) return null;

  const openLightbox = (p: GalleryPhoto) => {
    stop();
    setOpen(p);
  };
  const step = (by: number) => {
    goTo(idx + by);
    schedule();
  };

  return (
    <div className="impact-gallery" data-gallery-wrap="">
      <div
        className="photo-track"
        data-gallery=""
        onMouseEnter={stop}
        onMouseLeave={schedule}
        onFocus={stop}
        onBlur={schedule}
      >
        <div
          className={"photo-frame" + (ready ? " is-ready" : "")}
          role="group"
          aria-roledescription="carousel"
          aria-label="Photos of the team doing deliveries"
          onTouchStart={
            n > 1
              ? (e) => {
                  x0.current = e.touches[0].clientX;
                }
              : undefined
          }
          onTouchEnd={
            n > 1
              ? (e) => {
                  if (x0.current === null) return;
                  const dx = e.changedTouches[0].clientX - x0.current;
                  x0.current = null;
                  if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
                }
              : undefined
          }
        >
          {photos.map((p, j) => {
            const pos = posFor(j, idx, n);
            return (
              <div
                key={p.src}
                className="photo-slide"
                data-pos={pos}
                aria-hidden={pos === 0 ? "false" : "true"}
              >
                <button
                  type="button"
                  tabIndex={pos === 0 ? 0 : -1}
                  aria-label={
                    pos === 0
                      ? "View larger: " + (p.caption || "photo " + (j + 1) + " of " + n)
                      : "Show photo " + (j + 1) + " of " + n
                  }
                  onClick={() => {
                    if (j === idx) openLightbox(p);
                    else {
                      goTo(j);
                      schedule();
                    }
                  }}
                >
                  <img
                    src={p.small || p.src}
                    alt={p.caption || ""}
                    loading="lazy"
                    decoding="async"
                  />
                </button>
                {p.caption && <p className="photo-cap">{p.caption}</p>}
              </div>
            );
          })}
          {n > 1 && (
            <>
              <button
                type="button"
                className="photo-arrow photo-arrow-prev"
                aria-label="Previous photo"
                onClick={() => step(-1)}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
              <button
                type="button"
                className="photo-arrow photo-arrow-next"
                aria-label="Next photo"
                onClick={() => step(1)}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
            </>
          )}
        </div>
        {n > 1 && (
          <div className="photo-dots">
            {photos.map((p, j) => (
              <button
                key={p.src}
                type="button"
                className={j === idx ? "is-active" : undefined}
                aria-label={"Show photo " + (j + 1) + " of " + n}
                onClick={() => {
                  goTo(j);
                  schedule();
                }}
              />
            ))}
          </div>
        )}
      </div>
      {open && (
        // Closes on the button, Esc and a backdrop click; rotation resumes on every path.
        <dialog
          ref={dialog}
          className="photo-lightbox"
          onClose={() => {
            setOpen(null);
            schedule();
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) e.currentTarget.close();
          }}
        >
          <button
            type="button"
            className="photo-lightbox-close"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
          <img src={open.src} alt={open.caption || ""} />
          <p className="photo-lightbox-cap">{open.caption || ""}</p>
        </dialog>
      )}
    </div>
  );
}
