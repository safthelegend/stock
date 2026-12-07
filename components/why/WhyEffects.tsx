"use client";
/* The Our Why page's own behaviour (the old page's inline script):
   - the cover: scissors snip the tag, the tag drops and the box looks worried;
   - the numbers: the scissors snip the orange end off the SNAP bar;
   - the Sources popup (<dialog id="sources">), opened by the Sources button,
     any #src-N footnote link (which also highlights its entry), and arriving
     at #sources / #src-N;
   - the torn-paper filters scale down on narrow screens.
   Renders nothing; works on the page's server-rendered markup by id. */
import { useEffect } from "react";
import { boxHop, boxSetFace } from "@/lib/stb/box";
import { isReduced } from "@/lib/stb/motion";
import { TORN_FILTERS } from "@/lib/data/why";

const SRC_HASH = /^(sources|src-\d+)$/;

export default function WhyEffects() {
  /* ---------- the cover: scissors snip the tag ----------
     Scrolling the cover's first third brings the scissors in along the
     string, opening and closing as they go; past halfway they snip. The tag
     drops to the floor and the box looks worried. Scroll back up and the tag
     is hung back on and the box cheers up. Reduced motion: no scissors. */
  useEffect(() => {
    const art = document.getElementById("cutArt"), cover = document.getElementById("top"), box = document.getElementById("cutBox");
    if (!art || !cover || isReduced()) return;
    let cut = false, gone: ReturnType<typeof setTimeout> | undefined, ticking = false, raf = 0;
    function set(p: number) {
      const x = 108 - 37.9 * Math.min(1, p / 0.5);
      art!.style.setProperty("--sx", x.toFixed(2));
      art!.style.setProperty("--open", (cut ? 0 : 6 + 12 * Math.abs(Math.sin(p * 18))).toFixed(1));
      if (!cut && p >= 0.55) {
        cut = true;
        art!.classList.add("is-cut");
        boxSetFace(box, "lost");
        boxHop(box);
        clearTimeout(gone); gone = setTimeout(() => art!.classList.add("is-gone"), 650);
      } else if (cut && p < 0.3) {
        cut = false;
        clearTimeout(gone);
        art!.classList.remove("is-cut", "is-gone");
        boxSetFace(box, "happy");
      }
    }
    const tick = () => { ticking = false; set(Math.max(0, Math.min(1, scrollY / (cover.offsetHeight * 0.42)))); };
    const onScroll = () => { if (!ticking) { ticking = true; raf = requestAnimationFrame(tick); } };
    addEventListener("scroll", onScroll, { passive: true });
    tick();
    return () => {
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      clearTimeout(gone);
    };
  }, []);

  /* ---------- the numbers: snip the end off the bar ----------
     As the bar comes up the screen the scissors come down the dashed line,
     opening and closing, and cut through it; then the orange end drops to
     the floor. Scroll back and it goes back on. Reduced motion: already cut. */
  useEffect(() => {
    const bar = document.getElementById("cutBar");
    const track = bar?.querySelector<HTMLElement>(".cutbar-track");
    if (!bar || !track) return;
    if (isReduced()) { bar.classList.add("is-cut", "is-gone"); return; }
    let cut = false, gone: ReturnType<typeof setTimeout> | undefined, ticking = false, raf = 0;
    function set(p: number) {
      const H = track!.offsetHeight, start = -56, end = H + 18;
      const y = start + (end - start) * Math.min(1, p / 0.9);
      bar!.style.setProperty("--sy", y.toFixed(1) + "px");
      bar!.style.setProperty("--cut", Math.max(0, Math.min(1, y / H)).toFixed(3));
      bar!.style.setProperty("--open", (cut ? 0 : 4 + 14 * Math.abs(Math.sin(y * 0.11))).toFixed(1));
      if (!cut && p >= 0.97) {
        cut = true;
        bar!.classList.add("is-cut");
        clearTimeout(gone); gone = setTimeout(() => bar!.classList.add("is-gone"), 450);
      } else if (cut && p < 0.7) {
        cut = false;
        clearTimeout(gone);
        bar!.classList.remove("is-cut", "is-gone");
      }
    }
    const tick = () => {
      ticking = false;
      const vh = innerHeight, top = track.getBoundingClientRect().top;
      set(Math.max(0, Math.min(1, (vh * 0.9 - top) / (vh * 0.45))));
    };
    const onScroll = () => { if (!ticking) { ticking = true; raf = requestAnimationFrame(tick); } };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", tick);
    tick();
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", tick);
      cancelAnimationFrame(raf);
      clearTimeout(gone);
    };
  }, []);

  /* ---------- sources popup ----------
     A native <dialog>: Escape, focus trapping and the backdrop come free. */
  useEffect(() => {
    const dlg = document.getElementById("sources") as HTMLDialogElement | null;
    if (!dlg || typeof dlg.showModal !== "function") return;
    function open(targetId?: string) {
      if (!dlg!.open) dlg!.showModal();
      dlg!.querySelectorAll(".sources-list li.is-target").forEach((li) => li.classList.remove("is-target"));
      const li = targetId ? document.getElementById(targetId) : null;
      if (li && dlg!.contains(li)) {
        li.classList.add("is-target");
        li.scrollIntoView({ block: "center" });
      }
    }
    const openBtn = document.getElementById("sourcesOpen");
    const closeBtn = dlg.querySelector(".sd-close");
    const onOpen = () => open();
    const onClose = () => dlg.close();
    /* A click on the dim backdrop lands on the <dialog> itself. */
    const onDlgClick = (e: MouseEvent) => { if (e.target === dlg) dlg.close(); };
    /* Footnote links (#src-N) and links to this page's #sources (the
       footer's, via next/link) open the popup instead of navigating or
       gliding. Window capture runs before the smooth-scroll and next/link
       handlers. */
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href*='#']") as HTMLAnchorElement | null;
      if (!a || a.target) return;
      const url = new URL(a.href, location.href);
      const h = url.hash.slice(1);
      if (url.origin !== location.origin || url.pathname !== location.pathname || !SRC_HASH.test(h)) return;
      e.preventDefault();
      e.stopPropagation();
      open(h === "sources" ? undefined : h);
    };
    function fromHash() {
      const h = (location.hash || "").slice(1);
      if (h === "sources") open();
      else if (/^src-\d+$/.test(h)) open(h);
    }
    /* Clear the hash on close, so a Sources link opens it again. */
    const onDialogClose = () => {
      if (/^#(sources|src-\d+)$/.test(location.hash)) history.replaceState(history.state, "", location.pathname + location.search);
    };
    openBtn?.addEventListener("click", onOpen);
    closeBtn?.addEventListener("click", onClose);
    dlg.addEventListener("click", onDlgClick);
    dlg.addEventListener("close", onDialogClose);
    addEventListener("click", onClick, true);
    addEventListener("hashchange", fromHash);
    /* router.push("/why#sources") (the command palette) changes the URL
       without a hashchange event; the Navigation API still sees it. */
    const nav = (window as unknown as { navigation?: EventTarget }).navigation;
    const onEntry = () => setTimeout(fromHash, 0);
    nav?.addEventListener("currententrychange", onEntry);
    fromHash();
    return () => {
      openBtn?.removeEventListener("click", onOpen);
      closeBtn?.removeEventListener("click", onClose);
      dlg.removeEventListener("click", onDlgClick);
      dlg.removeEventListener("close", onDialogClose);
      removeEventListener("click", onClick, true);
      removeEventListener("hashchange", fromHash);
      nav?.removeEventListener("currententrychange", onEntry);
      if (dlg.open) dlg.close();
    };
  }, []);

  /* ---------- torn-paper responsive scale ---------- */
  useEffect(() => {
    const tornResize = () => {
      const narrow = innerWidth < 480;
      TORN_FILTERS.forEach(({ id, scale }) => {
        const dm = document.getElementById(id)?.querySelector("feDisplacementMap");
        if (dm) dm.setAttribute("scale", String(narrow ? Math.round(scale * 0.5) : scale));
      });
    };
    tornResize();
    addEventListener("resize", tornResize, { passive: true });
    return () => removeEventListener("resize", tornResize);
  }, []);

  return null;
}
