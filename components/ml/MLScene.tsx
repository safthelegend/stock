"use client";

import {
  createMascotBox,
  flightItems,
  initScrollScrub,
  type Flight,
  type FlyingItem,
} from "@/lib/stb/box3d";
import { easeOut, sub } from "@/lib/stb/motion";
import { useMotion } from "@/lib/stb/useMotion";
import { useEffect, useRef, type ReactNode } from "react";

/* Count the Box, in 3D (machine-learning.html's inline script).
   The home page's box (createMascotBox) in the Count the Box kraft, read
   from .ml-boxwrap through varsFrom, driven by initScrollScrub over 240vh:
   the lid opens, five items lift out one by one, the camera corners close
   in, the tally badge ticks once per item and a scan line passes over.
   Under reduced motion / lite: no pin, the finished scene drawn once.
   `children` is the copy column (.ml-copy). */

const SWING = (18 * Math.PI) / 180;
const LID_BY = 0.3; /* the lid is fully open by this much of the scrub */
const FLIGHT = 0.3; /* how much of the scrub each item takes to land */
const COUNTED = 0.55; /* an item is tallied once it is this far out */
const ITEMS: Flight[] = [
  {
    kind: "apple",
    from: [-0.25, 0.1, 0.15],
    to: [-1.2, 1.0, 0.4],
    size: 0.32,
    spin: -0.5,
    at: 0.16,
  },
  {
    kind: "banana",
    from: [-0.05, 0.1, 0.12],
    to: [-0.62, 1.6, 0.2],
    size: 0.4,
    spin: 0.7,
    at: 0.24,
  },
  { kind: "apple", from: [0.02, 0.1, 0.1], to: [0.02, 1.74, 0.1], size: 0.3, spin: 0.2, at: 0.32 },
  { kind: "apple", from: [0.12, 0.1, 0.12], to: [0.62, 1.6, 0.2], size: 0.3, spin: 0.45, at: 0.4 },
  {
    kind: "banana",
    from: [0.28, 0.1, 0.15],
    to: [1.2, 0.98, 0.4],
    size: 0.42,
    spin: -0.7,
    at: 0.48,
  },
];
/* The canvas's own camera (BOX), so each detection box lands on its item. */
const PITCH = Math.atan2(0.85, 5.1),
  CP = Math.cos(PITCH),
  SP = Math.sin(PITCH);

export default function MLScene({ children }: { children: ReactNode }) {
  const { reduced } = useMotion();
  const pinRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const cueRef = useRef<HTMLParagraphElement>(null);
  const detRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tickRefs = useRef<(SVGLineElement | null)[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current,
      wrap = wrapRef.current,
      frame = frameRef.current;
    const pin = pinRef.current,
      stage = stageRef.current,
      cue = cueRef.current;
    if (!canvas || !wrap || !frame || !pin || !stage) return;
    let box: ReturnType<typeof createMascotBox>;
    try {
      box = createMascotBox(canvas, { reduced, varsFrom: wrap });
    } catch {
      return;
    }
    const boxes = detRefs.current,
      ticks = tickRefs.current;

    function project(p: number[], yaw: number, size: number) {
      const W = canvas!.getBoundingClientRect().width,
        focal = W / 2 / Math.tan((17.5 * Math.PI) / 180);
      const cy = Math.cos(yaw),
        sy = Math.sin(yaw);
      const x = p[0] * cy + p[2] * sy;
      let z = -p[0] * sy + p[2] * cy,
        y = p[1] - 0.45;
      y -= 0.85;
      z -= 5.1;
      const yv = y * CP - z * SP,
        d = Math.max(0.05, -(y * SP + z * CP));
      return { x: W / 2 + (focal * x) / d, y: W / 2 - (focal * yv) / d, s: (focal * size) / d };
    }
    function placeDets(list: FlyingItem[], yaw: number) {
      const seen: Record<number, boolean> = {};
      list.forEach((o) => {
        const el = boxes[o.i];
        if (!el) return;
        const q = project(o.p, yaw, o.size),
          side = q.s * 1.3;
        el.style.left = (q.x - side / 2).toFixed(1) + "px";
        el.style.top = (q.y - side / 2).toFixed(1) + "px";
        el.style.width = el.style.height = side.toFixed(1) + "px";
        el.classList.toggle("on", o.t >= COUNTED);
        seen[o.i] = true;
      });
      boxes.forEach((el, i) => {
        if (el && !seen[i]) el.classList.remove("on");
      });
    }
    let shown = -1;
    function tally(n: number) {
      if (n === shown) return;
      shown = n;
      ticks.forEach((t, i) => t?.classList.toggle("on", i < n));
    }
    function paint(p: number, still: boolean) {
      const yaw = still ? 0.25 : (-1 + 2 * p) * SWING,
        list = flightItems(ITEMS, p, { still, span: FLIGHT });
      box.render({
        lid: box.lidAngle(Math.min(1, p / LID_BY) * 0.7),
        yaw,
        shine: still ? null : sub(p, 0.04, 0.3),
        shineWidth: 0.6,
        items: list,
      });
      placeDets(list, yaw);
      frame!.style.setProperty("--k", easeOut(sub(p, 0.06, 0.42)).toFixed(3));
      const s = sub(p, 0.62, 0.92);
      frame!.style.setProperty("--scan", (20 + 58 * s).toFixed(1) + "%");
      frame!.style.setProperty("--scanOn", still ? "0" : Math.sin(Math.PI * s).toFixed(3));
      let n = 0;
      ITEMS.forEach((it) => {
        if (still || p >= it.at + FLIGHT * COUNTED) n++;
      });
      tally(n);
    }

    if (reduced) {
      const still = () => {
        box.resize();
        paint(1, true);
      };
      still();
      addEventListener("resize", still, { passive: true });
      return () => {
        removeEventListener("resize", still);
        box.destroy();
      };
    }
    const scrub = initScrollScrub({
      section: pin,
      sticky: stage,
      scrollLength: 240,
      onProgress(p) {
        paint(p, false);
        cue?.classList.toggle("gone", p > 0.03);
      },
    });
    return () => {
      scrub.stop();
      box.destroy();
    };
  }, [reduced]);

  return (
    <div id="mlpin" ref={pinRef}>
      <main id="top" className="ml-stage" ref={stageRef}>
        <div className="ml-grid">
          {children}
          <div className="ml-boxwrap" id="mlBoxWrap" ref={wrapRef}>
            <canvas
              ref={canvasRef}
              id="mlBox"
              width={520}
              height={520}
              role="img"
              aria-label="A kraft cardboard Stock The Block box with a smiling face. As you scroll, its lid opens, apples and bananas lift out, camera corners close in around it and a tally counts each item."
            />
            <div className="ml-frame" id="mlFrame" aria-hidden="true" ref={frameRef}>
              <span className="ml-corner tl" />
              <span className="ml-corner tr" />
              <span className="ml-corner bl" />
              <span className="ml-corner br" />
              <span className="ml-scan" />
              <div id="mlDets">
                {ITEMS.map((it, i) => (
                  <div
                    key={i}
                    className="ml-det"
                    ref={(el) => {
                      detRefs.current[i] = el;
                    }}
                  >
                    <b>{it.kind}</b>
                  </div>
                ))}
              </div>
              <svg className="ml-tally" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="44" />
                {[30, 43, 56, 69].map((x, i) => (
                  <line
                    key={x}
                    x1={x}
                    y1="30"
                    x2={x}
                    y2="70"
                    ref={(el) => {
                      tickRefs.current[i] = el;
                    }}
                  />
                ))}
                <line
                  className="strike"
                  x1="22"
                  y1="64"
                  x2="78"
                  y2="36"
                  ref={(el) => {
                    tickRefs.current[4] = el;
                  }}
                />
              </svg>
            </div>
          </div>
        </div>
        <p className="ml-cue" id="mlCue" aria-hidden="true" ref={cueRef}>
          Scroll
        </p>
      </main>
    </div>
  );
}
