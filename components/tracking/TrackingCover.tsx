"use client";

import { boxFlaps, boxSetFace } from "@/lib/stb/box";
import { isReduced } from "@/lib/stb/motion";
import { useEffect } from "react";

/* The cover: the box walks to the fridge. --p runs 0 to 1 as the cover
   scrolls away (and a few steps on its own at load, so it is plainly going
   somewhere). The street eases after it at a walking pace, the feet step
   while it moves, and at the fridge the box stops, opens and a check pops.
   Reduced motion: it is already there. Renders nothing; works on #trkArt. */

export default function TrackingCover() {
  useEffect(() => {
    const art = document.getElementById("trkArt");
    if (!art) return;
    const box = art.querySelector(".trk-box");
    const reduced = isReduced();
    let cur = 0,
      tgt = 0,
      auto = 0,
      raf = 0,
      there = false,
      span = 300;
    let faceT: ReturnType<typeof setTimeout> | undefined;
    function arrive(on: boolean) {
      if (on === there) return;
      there = on;
      art!.classList.toggle("is-there", on);
      boxFlaps(box, on);
      clearTimeout(faceT);
      if (on && !reduced) {
        boxSetFace(box, "wow");
        faceT = setTimeout(() => boxSetFace(box, "happy"), 1100);
      } else boxSetFace(box, "happy");
    }
    if (reduced) {
      art.style.setProperty("--p", "1");
      arrive(true);
      return () => clearTimeout(faceT);
    }
    function measure() {
      const r = art!.getBoundingClientRect();
      span = Math.max(160, r.top + scrollY + r.height * 0.45 - 40);
    }
    function loop() {
      raf = 0;
      const d = tgt - cur;
      cur = Math.abs(d) < 0.0006 ? tgt : cur + Math.max(-0.011, Math.min(0.011, d * 0.08));
      art!.style.setProperty("--p", cur.toFixed(4));
      art!.classList.toggle("walking", Math.abs(tgt - cur) > 0.01);
      if (cur > 0.985) arrive(true);
      else if (cur < 0.9) arrive(false);
      if (cur !== tgt) raf = requestAnimationFrame(loop);
    }
    function kick() {
      tgt = Math.max(auto, Math.min(1, scrollY / span));
      if (!raf) raf = requestAnimationFrame(loop);
    }
    const onResize = () => {
      measure();
      kick();
    };
    measure();
    addEventListener("scroll", kick, { passive: true });
    addEventListener("resize", onResize, { passive: true });
    const autoT = setTimeout(() => {
      auto = 0.05;
      kick();
    }, 700);
    kick();
    return () => {
      removeEventListener("scroll", kick);
      removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
      clearTimeout(autoT);
      clearTimeout(faceT);
    };
  }, []);
  return null;
}
