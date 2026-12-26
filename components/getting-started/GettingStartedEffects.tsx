"use client";

import { boxFlaps, boxHop } from "@/lib/stb/box";
import { isReduced } from "@/lib/stb/motion";
import { useEffect } from "react";

/* The cover: the box opens as the page arrives, full of food, and what you
   need pops out around it. Reduced motion: it's all simply there. Renders
   nothing; works on #kitArt / #kitBox. */

export default function GettingStartedEffects() {
  useEffect(() => {
    const art = document.getElementById("kitArt"),
      box = document.getElementById("kitBox");
    const items = art ? Array.from(art.querySelectorAll(".gs-item")) : [];
    if (!art) return;
    if (isReduced()) {
      boxFlaps(box, true);
      return;
    }
    art.classList.add("armed");
    const timers = [
      setTimeout(() => boxFlaps(box, true), 400),
      setTimeout(() => boxHop(box), 800),
      ...items.map((el, i) => setTimeout(() => el.classList.add("on"), 900 + i * 180)),
    ];
    return () => {
      timers.forEach(clearTimeout);
      art.classList.remove("armed");
      items.forEach((el) => el.classList.remove("on"));
    };
  }, []);
  return null;
}
