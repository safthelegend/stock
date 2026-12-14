"use client";

import { PARTNERS } from "@/lib/home/content";
import { useHydrated } from "@/lib/hooks/useHydrated";
import { useMotion } from "@/lib/stb/useMotion";
import { useEffect, useRef } from "react";

/* ---------- Partners & Press: a strip of logos ---------- (mainpage.js)
   Built from PARTNERS (the same list as the cards above it). The logos
   scroll past like "Built by students from". Hovering one (tapping it on a
   phone, or Enter) stops the strip, glides that logo over to the left and
   brings its blurb in beside it. Moving away, the x, Escape or a tap
   outside sends it back and the strip carries on. While it's on, the
   section gets .pp-on (design.css hides the cards). Under reduced motion it
   isn't rendered and the cards stay as they are.

   The strip and the flying logo are measured and animated (Web Animations)
   in place, so this component renders the .pp shell and drives its insides
   imperatively. */

const EASE = "cubic-bezier(0.22,1,0.36,1)";

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = cls;
  if (text) e.textContent = text;
  return e;
}
function markFor(i: number) {
  const m = el("span", "endorse-mark endorse-" + PARTNERS[i].mark);
  m.setAttribute("aria-hidden", "true");
  return m;
}

export default function PartnerStrip() {
  const hydrated = useHydrated();
  const { reduced } = useMotion();
  const on = hydrated && !reduced && typeof document.body.animate === "function";
  const ppRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const pp = ppRef.current,
      rail = railRef.current,
      spot = spotRef.current,
      slot = slotRef.current;
    const copy = copyRef.current,
      closeBtn = closeRef.current;
    if (!on || !pp || !rail || !spot || !slot || !copy || !closeBtn) return;
    const section = pp.closest("section");
    section?.classList.add("pp-on");

    /* One row of the logos, repeated until it's wider than the strip, then
       that row twice so the loop never shows a gap. Only the first set can
       be tabbed to. */
    function build() {
      const row = el("ul", "pp-row");
      let reps = 0;
      rail!.replaceChildren(row);
      do {
        PARTNERS.forEach((it, i) => {
          const li = document.createElement("li"),
            b = el("button", "pp-item");
          b.type = "button";
          b.setAttribute("data-i", String(i));
          if (reps) {
            b.tabIndex = -1;
            li.setAttribute("aria-hidden", "true");
          } else b.setAttribute("aria-label", it.name + ": read about them");
          b.appendChild(markFor(i));
          li.appendChild(b);
          row.appendChild(li);
        });
        reps++;
      } while (row.scrollWidth < pp!.clientWidth && reps < 12);
      const copyRow = row.cloneNode(true) as HTMLElement;
      copyRow.setAttribute("aria-hidden", "true");
      copyRow.querySelectorAll("button").forEach((b) => {
        b.tabIndex = -1;
        b.removeAttribute("aria-label");
      });
      rail!.appendChild(copyRow);
      rail!.style.setProperty("--pp-dur", (row.scrollWidth / 42).toFixed(1) + "s"); // about 42px a second
    }
    build();

    function rel(node: Element) {
      const r = node.getBoundingClientRect(),
        p = pp!.getBoundingClientRect();
      return { x: r.left - p.left, y: r.top - p.top, w: r.width, h: r.height };
    }
    let openBtn: HTMLElement | null = null,
      fly: HTMLElement | null = null;
    let busy = false,
      wantClose = false,
      byKeyboard = false,
      dead = false;
    let anim: Animation | null = null;

    function show(btn: HTMLElement) {
      if (busy || openBtn) return;
      const i = Number(btn.getAttribute("data-i")),
        it = PARTNERS[i],
        src = btn.querySelector<HTMLElement>(".endorse-mark")!;
      busy = true;
      openBtn = btn;
      // The logo's slot on the left, the words on the right.
      slot!.replaceChildren(markFor(i));
      const parts: HTMLElement[] = [
        el("p", "endorse-kicker", it.kicker),
        el("h3", "endorse-name", it.name),
        el("p", "endorse-text", it.text),
      ];
      if (it.href && it.linkText) {
        const link = el("a", "doc-toggle endorse-link", it.linkText + " ");
        link.href = it.href;
        link.target = "_blank";
        link.rel = "noopener";
        link.appendChild(el("span", "", "→")).setAttribute("aria-hidden", "true");
        parts.push(link);
      }
      copy!.replaceChildren(...parts);
      pp!.classList.add("is-open");
      // The box grows to fit the blurb; the spotlight's height is set first
      // so the logo's landing spot doesn't move while it grows.
      spot!.style.height = "";
      const h = Math.max(
        spot!.offsetHeight,
        parseFloat(getComputedStyle(pp!).getPropertyValue("--pp-h0")) || 190,
      );
      spot!.style.height = h + "px";
      pp!.style.height = h + "px";
      // The logo flies from where it was in the strip to its slot.
      const a = rel(src),
        b = rel(slot!.firstChild as Element);
      const f = markFor(i);
      fly = f;
      f.classList.add("pp-fly");
      f.style.left = b.x + "px";
      f.style.top = b.y + "px";
      f.style.width = b.w + "px";
      f.style.height = b.h + "px";
      pp!.appendChild(f);
      src.style.visibility = "hidden";
      anim = f.animate(
        [
          {
            transform:
              "translate(" + (a.x - b.x) + "px," + (a.y - b.y) + "px) scale(" + a.w / b.w + ")",
          },
          { transform: "none" },
        ],
        { duration: 560, easing: EASE },
      );
      anim.onfinish = () => {
        if (dead) return;
        pp!.classList.add("is-told");
        busy = false;
        if (byKeyboard) closeBtn!.focus({ preventScroll: true });
        if (wantClose) hide();
      };
    }

    let shrinkTimer: ReturnType<typeof setTimeout> | undefined;
    function hide() {
      if (!openBtn || !fly) return;
      if (busy) {
        wantClose = true;
        return;
      }
      wantClose = false;
      busy = true;
      const btn = openBtn,
        src = btn.querySelector<HTMLElement>(".endorse-mark")!,
        f = fly;
      pp!.classList.remove("is-told");
      const a = rel(src),
        b = rel(f);
      anim = f.animate(
        [
          { transform: "none" },
          {
            transform:
              "translate(" + (a.x - b.x) + "px," + (a.y - b.y) + "px) scale(" + a.w / b.w + ")",
          },
        ],
        { duration: 480, delay: 90, easing: EASE, fill: "forwards" },
      );
      shrinkTimer = setTimeout(() => {
        pp!.classList.remove("is-open");
        pp!.style.height = "";
      }, 260);
      anim.onfinish = () => {
        if (dead) return;
        src.style.visibility = "";
        f.remove();
        fly = null;
        slot!.replaceChildren();
        spot!.style.height = "";
        openBtn = null;
        busy = false;
        if (byKeyboard) btn.focus({ preventScroll: true });
        byKeyboard = false;
      };
    }

    // Hover (with a mouse): a short pause first, so sweeping across the
    // strip doesn't set them off.
    let hoverTimer: ReturnType<typeof setTimeout> | undefined;
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const btn = (e.target as Element).closest<HTMLElement>(".pp-item");
      clearTimeout(hoverTimer);
      if (btn) hoverTimer = setTimeout(() => show(btn), 160);
    };
    const onOut = (e: PointerEvent) => {
      if (e.pointerType === "mouse") clearTimeout(hoverTimer);
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === "mouse") {
        clearTimeout(hoverTimer);
        hide();
      }
    };
    const onClick = (e: MouseEvent) => {
      const btn = (e.target as Element).closest<HTMLElement>(".pp-item");
      if (!btn) return;
      byKeyboard = e.detail === 0;
      show(btn);
    };
    const onClose = (e: MouseEvent) => {
      byKeyboard = e.detail === 0;
      hide();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && openBtn) {
        byKeyboard = true;
        hide();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (openBtn && !pp!.contains(e.target as Node)) hide();
    };
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (!openBtn) build();
      }, 200);
    };
    rail.addEventListener("pointerover", onOver);
    rail.addEventListener("pointerout", onOut);
    pp.addEventListener("pointerleave", onLeave);
    rail.addEventListener("click", onClick);
    closeBtn.addEventListener("click", onClose);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    addEventListener("resize", onResize, { passive: true });

    return () => {
      dead = true;
      anim?.cancel();
      clearTimeout(hoverTimer);
      clearTimeout(resizeTimer);
      clearTimeout(shrinkTimer);
      rail.removeEventListener("pointerover", onOver);
      rail.removeEventListener("pointerout", onOut);
      pp.removeEventListener("pointerleave", onLeave);
      rail.removeEventListener("click", onClick);
      closeBtn.removeEventListener("click", onClose);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
      removeEventListener("resize", onResize);
      fly?.remove();
      rail.replaceChildren();
      slot.replaceChildren();
      copy.replaceChildren();
      pp.classList.remove("is-open", "is-told");
      pp.style.height = "";
      spot.style.height = "";
      section?.classList.remove("pp-on");
    };
  }, [on]);

  if (!on) return null;
  return (
    <div className="pp" ref={ppRef}>
      <div className="pp-track">
        <div className="pp-rail" ref={railRef}></div>
      </div>
      <div className="pp-spot" role="region" aria-label="About this partner" ref={spotRef}>
        <div className="pp-slot" ref={slotRef}></div>
        <div className="pp-copy" aria-live="polite" ref={copyRef}></div>
        <button type="button" className="pp-close" aria-label="Back to all partners" ref={closeRef}>
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
