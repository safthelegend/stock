"use client";

import SiteLink from "@/components/site/SiteLink";
import CardboardBox from "@/components/site/CardboardBox";
import { isReduced } from "@/lib/stb/motion";
import { useEffect, useRef } from "react";
import Fridge from "./Fridge";

/* The end of the trip: the box at a community fridge. The door is open and
   the food is on the shelf from the start; with motion allowed the door
   opens when you get there. */

export default function TheEnd() {
  const art = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = art.current;
    if (!el || isReduced() || el.getBoundingClientRect().top < innerHeight) return;
    el.classList.add("is-shut");
    const io = new IntersectionObserver(
      (es) => {
        if (!es[0].isIntersecting) return;
        el.classList.remove("is-shut");
        io.disconnect();
      },
      { threshold: 0.7 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div className="end-grid">
      <div className="end-art" ref={art} aria-hidden="true">
        <CardboardBox className="end-box" tone="green" open />
        <Fridge />
        <i className="end-ground" />
      </div>
      <div className="end-copy">
        <h2 id="joinHd">Then it’s free for anyone.</h2>
        <p>You don’t need to sign up or show ID. Open the door and take what you need.</p>
        <div className="cover-actions">
          <SiteLink href="/fridges" className="cover-btn">
            Find a fridge
          </SiteLink>
          <SiteLink href="/work-with-us" className="cover-btn ghost">
            Work with us
          </SiteLink>
        </div>
      </div>
    </div>
  );
}
