"use client";

import CardboardBox from "@/components/site/CardboardBox";
import { isReduced } from "@/lib/stb/motion";
import { useEffect, useRef } from "react";

/* The dashed route down the home page and the box that follows it, in the
   margins of a wide screen. The route is drawn once per layout from where the
   sections really are; on scroll only the box's transform changes. Narrower
   screens and reduced motion keep the plain dashed lines between sections,
   with the box standing on each (RouteStop). */

const WIDE = "(min-width: 1260px)";
const R = 28; // corner radius

/** One stop: a dashed line with the box standing on it. */
export function RouteStop({ at }: { at: number }) {
  return (
    <div className="route-stop" aria-hidden="true">
      <CardboardBox tone="green" className="route-stop-box" style={{ left: at + "%" }} />
    </div>
  );
}

export default function Route() {
  const svg = useRef<SVGSVGElement>(null);
  const rider = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const host = svg.current?.parentElement,
      box = rider.current;
    if (!host || !box || isReduced()) return;
    const mq = matchMedia(WIDE);
    const [pathA, pathB] = Array.from(svg.current!.querySelectorAll("path"));
    let raf = 0,
      tops: number[] = [], // page y each sample of the route is reached at
      pts: [number, number][] = [],
      cur: [number, number] | null = null,
      from = 0,
      to = 0,
      gap: [number, number] = [0, 0];

    function build() {
      // Leaving the page: its size changes once more before this is cleaned up.
      if (!svg.current || !host!.isConnected) return;
      host!.classList.toggle("has-route", mq.matches);
      if (!mq.matches) return;
      const ticketEl = document.querySelector(".track-card") || host!;
      const h = host!.getBoundingClientRect(),
        y = (sel: string, edge: "top" | "bottom" = "top") =>
          host!.querySelector(sel)!.getBoundingClientRect()[edge] - h.top;
      const wrap = host!.querySelector("#latest .wrap")!.getBoundingClientRect();
      const L = Math.max(46, wrap.left - h.left - 34),
        X = h.width - L,
        ticket = ticketEl.getBoundingClientRect();
      const x0 = ticket.left - h.left + ticket.width / 2,
        y0 = y("#latest") + 52,
        how = y(".hw-street", "bottom"),
        g2 = y("#partners .route-stop", "bottom"),
        end = y(".end-ground", "bottom");
      const turn = (x: number, yy: number, dx: number, down: boolean) =>
        down
          ? `H${x - dx * R} Q${x} ${yy} ${x} ${yy + R}`
          : `V${yy - R} Q${x} ${yy} ${x + dx * R} ${yy}`;
      // From the ticket, across to the left margin, down to the street.
      pathA.setAttribute(
        "d",
        `M${x0} ${y("#latest")} V${y0 - R} Q${x0} ${y0} ${x0 - R} ${y0} ` +
          turn(L, y0, -1, true) +
          ` V${how}`,
      );
      // Off the street, down beside the map, across past the fridges, home.
      pathB.setAttribute(
        "d",
        `M${X - 60} ${how} ` +
          turn(X, how, 1, true) +
          " " +
          turn(X, g2, -1, false) +
          " " +
          turn(L, g2, -1, true) +
          " " +
          turn(L, end, 1, false) +
          ` H${L + 90}`,
      );
      svg.current.setAttribute("viewBox", `0 0 ${h.width} ${h.height}`);
      pts = [];
      tops = [];
      gap = [y("#how") - 40, y("#how", "bottom") - 60];
      for (const p of [pathA, pathB]) {
        const len = p.getTotalLength();
        for (let s = 0; s <= len; s += 8) {
          const q = p.getPointAtLength(s);
          pts.push([q.x, q.y]);
        }
      }
      // Sideways stretches take a little scroll of their own, so the box
      // walks across instead of jumping.
      let extra = 0;
      const raw = pts.map((q, i) => {
        if (i)
          extra +=
            Math.max(0, Math.abs(q[0] - pts[i - 1][0]) - Math.abs(q[1] - pts[i - 1][1])) * 0.42;
        return q[1] + extra;
      });
      // Hand that extra back evenly so the box stays level with the reader.
      const total = raw[raw.length - 1] - raw[0],
        real = pts[pts.length - 1][1] - pts[0][1];
      tops = raw.map((v) => pts[0][1] + ((v - raw[0]) / total) * real);
      from = tops[0];
      to = tops[tops.length - 1];
    }
    function at(f: number): [number, number] {
      let a = 0,
        b = tops.length - 1;
      while (b - a > 1) {
        const m = (a + b) >> 1;
        if (tops[m] <= f) a = m;
        else b = m;
      }
      return pts[f <= from ? 0 : f >= to ? tops.length - 1 : a];
    }
    function loop() {
      raf = 0;
      if (!mq.matches || !pts.length) return;
      const top = host!.getBoundingClientRect().top;
      const f = innerHeight * 0.6 - top,
        t = at(f);
      if (!cur || Math.hypot(t[0] - cur[0], t[1] - cur[1]) > 2400) cur = [t[0], t[1]];
      const dx = t[0] - cur[0],
        dy = t[1] - cur[1];
      cur = Math.hypot(dx, dy) < 0.4 ? [t[0], t[1]] : [cur[0] + dx * 0.2, cur[1] + dy * 0.2];
      box!.style.transform = `translate3d(${cur[0].toFixed(1)}px,${cur[1].toFixed(1)}px,0)`;
      // Off duty before the trip starts, while the street has its own box,
      // and once it's home.
      const show = f > from - 10 && f < to - 30 && !(cur[1] > gap[0] && cur[1] < gap[1]);
      box!.classList.toggle("is-on", show);
      if (cur[0] !== t[0] || cur[1] !== t[1]) raf = requestAnimationFrame(loop);
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const redo = () => {
      build();
      kick();
    };
    redo();
    const ro = new ResizeObserver(redo); // photos and maps change the height
    ro.observe(host);
    addEventListener("scroll", kick, { passive: true });
    mq.addEventListener("change", redo);
    return () => {
      ro.disconnect();
      removeEventListener("scroll", kick);
      mq.removeEventListener("change", redo);
      cancelAnimationFrame(raf);
      host.classList.remove("has-route");
    };
  }, []);

  return (
    <>
      <svg className="route" ref={svg} aria-hidden="true">
        <path />
        <path />
      </svg>
      <span className="route-rider" ref={rider} aria-hidden="true">
        <CardboardBox tone="green" />
      </span>
    </>
  );
}
