"use client";

import { boxFlaps, boxHop, boxSetFace } from "@/lib/stb/box";
import { isReduced } from "@/lib/stb/motion";
import { useEffect } from "react";

/* The cover: unboxing. The box opens as the page arrives and the first thing
   pops out; the rest pop out one by one as you scroll down the cover, and
   drop back in if you scroll up. Reduced motion: the box is open with all
   of them out. Renders nothing; works on #kitArt / #kitBox. */

export default function GettingStartedEffects() {
  useEffect(() => {
    const art = document.getElementById("kitArt"),
      cover = document.getElementById("top"),
      box = document.getElementById("kitBox");
    const items = art ? Array.from(art.querySelectorAll(".gs-item")) : [];
    if (!art || !cover || !items.length) return;
    if (isReduced()) {
      boxFlaps(box, true);
      return;
    }
    const FIRST = 1,
      n = items.length;
    let shown = 0,
      base = 0,
      ticking = false,
      raf = 0;
    let calm: ReturnType<typeof setTimeout> | undefined;
    art.classList.add("armed");
    function show(k: number) {
      if (k === shown) return;
      if (k > shown) {
        boxHop(box);
        boxSetFace(box, "wow");
        clearTimeout(calm);
        calm = setTimeout(() => boxSetFace(box, "happy"), 900);
      }
      items.forEach((el, i) => el.classList.toggle("on", i < k));
      shown = k;
    }
    function want() {
      const p = Math.max(0, Math.min(1, scrollY / (cover!.offsetHeight * 0.45)));
      return Math.min(n, base + Math.ceil(p * (n - FIRST)));
    }
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      raf = requestAnimationFrame(() => {
        ticking = false;
        show(want());
      });
    };
    addEventListener("scroll", onScroll, { passive: true });
    const t1 = setTimeout(() => boxFlaps(box, true), 450);
    const t2 = setTimeout(() => {
      base = FIRST;
      show(Math.max(shown, want()));
    }, 900);
    return () => {
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(calm);
      art.classList.remove("armed");
      items.forEach((el) => el.classList.remove("on"));
    };
  }, []);
  return null;
}
