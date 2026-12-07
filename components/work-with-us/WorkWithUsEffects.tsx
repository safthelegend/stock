"use client";
/* The Work With Us page's own behaviour (the old page's inline script):
   - the cover box opens as the page arrives and the food pops out; scrolled
     down to the form it is packed (lid shuts), back up it opens again;
   - the "pick a way in" links ([data-role]) choose the form's role, glide
     down to the form and focus the role menu;
   - /work-with-us?as=student|school|dropoff|press picks the role too.
   Renders nothing; works on the page's markup by id. */
import { useEffect } from "react";
import { boxFlaps } from "@/lib/stb/box";
import { isReduced } from "@/lib/stb/motion";
import { ROLE_FROM_AS } from "@/lib/data/workWithUs";

function roleSelect(): HTMLSelectElement | null {
  const form = document.getElementById("joinForm") as HTMLFormElement | null;
  return form ? (form.elements.namedItem("role") as HTMLSelectElement | null) : null;
}

function pick(role: string | null) {
  const sel = roleSelect();
  if (!sel || !role) return;
  if (!Array.prototype.some.call(sel.options, (o: HTMLOptionElement) => o.value === role)) return;
  sel.value = role;
  sel.classList.remove("is-picked"); void sel.offsetWidth; sel.classList.add("is-picked");
}

export default function WorkWithUsEffects() {
  useEffect(() => {
    const box = document.getElementById("heroBox");
    if (!box) return;
    const t = setTimeout(() => boxFlaps(box, true), isReduced() ? 0 : 450);
    let io: IntersectionObserver | undefined;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver((en) => {
        const e = en[en.length - 1];
        if (e.intersectionRatio >= 0.6) boxFlaps(box, true);
        else if (e.intersectionRatio < 0.35) boxFlaps(box, false);
      }, { threshold: [0, 0.35, 0.6, 1] });
      io.observe(box);
    }
    return () => { clearTimeout(t); io?.disconnect(); };
  }, []);

  useEffect(() => {
    /* Window capture, so this runs before the smooth-scroll glide (which
       would otherwise take the #join link and stop it here). */
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[data-role]");
      const sel = roleSelect();
      if (!a || !sel) return;     /* already sent: just follow the link */
      e.preventDefault();
      e.stopPropagation();
      pick(a.getAttribute("data-role"));
      document.getElementById("join")?.scrollIntoView({ behavior: isReduced() ? "auto" : "smooth", block: "start" });
      history.replaceState(history.state, "", "#join");
      sel.focus({ preventScroll: true });
    };
    addEventListener("click", onClick, true);
    const as = new URLSearchParams(location.search).get("as");
    if (as && ROLE_FROM_AS[as]) pick(ROLE_FROM_AS[as]);
    return () => removeEventListener("click", onClick, true);
  }, []);

  return null;
}
