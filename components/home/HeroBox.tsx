"use client";

import { createMascotBox, flightItems, type Flight } from "@/lib/stb/box3d";
import { clamp01 } from "@/lib/stb/motion";
import { onThemeChange } from "@/lib/stb/theme";
import { useMotion } from "@/lib/stb/useMotion";
import { useEffect, useRef } from "react";
import { POP_EVENT } from "./Milestone";

/* The 3D box on the hero's scale. It sways a little by itself; drag it (or
   use the arrow keys) to turn it, and tap it (or press Enter) to pop the lid
   and send some fruit up. It only draws while it's on screen. */

const RAD = Math.PI / 180;
const MAX_YAW = 60 * RAD;
const SWAY = 16 * RAD;
const SWAY_MS = 7000;
/** One pop: the lid opens and the fruit goes up, then it all comes back. */
const POP_MS = 3200;

const FRUIT: Flight[] = [
  {
    kind: "apple",
    from: [-0.25, 0.1, 0.15],
    to: [-1.1, 1.02, 0.4],
    size: 0.34,
    spin: -0.5,
    at: 0.22,
  },
  {
    kind: "banana",
    from: [-0.05, 0.1, 0.12],
    to: [-0.5, 1.5, 0.2],
    size: 0.4,
    spin: 0.7,
    at: 0.29,
  },
  { kind: "apple", from: [0.12, 0.1, 0.12], to: [0.5, 1.5, 0.2], size: 0.3, spin: 0.45, at: 0.36 },
  {
    kind: "banana",
    from: [0.28, 0.1, 0.15],
    to: [1.1, 0.98, 0.4],
    size: 0.42,
    spin: -0.7,
    at: 0.43,
  },
];

/** 0 → 1 → 0 over a pop, holding open for a moment in the middle. */
function popShape(t: number): number {
  const ease = (x: number) => x * x * (3 - 2 * x);
  return t < 0.38 ? ease(t / 0.38) : t < 0.6 ? 1 : ease(clamp01((1 - t) / 0.4));
}
const clampYaw = (v: number) => Math.max(-MAX_YAW, Math.min(MAX_YAW, v));

export default function HeroBox() {
  const { reduced } = useMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let box: ReturnType<typeof createMascotBox>;
    try {
      box = createMascotBox(canvas, { reduced, varsFrom: canvas });
    } catch {
      return;
    }
    if (reduced) {
      const still = () => {
        box.resize();
        box.render({ lid: 0, yaw: -14 * RAD });
      };
      still();
      addEventListener("resize", still, { passive: true });
      const offTheme = onThemeChange(still);
      return () => {
        removeEventListener("resize", still);
        offTheme();
        box.destroy();
      };
    }

    let raf = 0,
      yaw = 0,
      held = 0, // where it's been turned to
      drag: { id: number; x: number; from: number; moved: boolean } | null = null,
      letGo = -1e9,
      popAt = -1e9;
    const pop = () => {
      if (performance.now() - popAt > POP_MS) popAt = performance.now();
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      // A turned box stays put for a second and a half, then drifts back.
      if (!drag && now - letGo > 1500) held *= 0.96;
      const sway = drag ? 0 : Math.sin((now / SWAY_MS) * Math.PI * 2) * SWAY;
      yaw += (clampYaw(held + sway) - yaw) * 0.14;
      const p = popShape(clamp01((now - popAt) / POP_MS));
      box.render({ lid: box.lidAngle(p), yaw, items: flightItems(FRUIT, p) });
    };
    const play = (on: boolean) => {
      cancelAnimationFrame(raf);
      raf = on ? requestAnimationFrame(frame) : 0;
    };
    const io = new IntersectionObserver((es) => play(es[0].isIntersecting));
    io.observe(canvas);
    const first = setTimeout(pop, 1300); // says hello once

    const onDown = (e: PointerEvent) => {
      drag = { id: e.pointerId, x: e.clientX, from: yaw, moved: false };
      held = yaw;
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 6) drag.moved = true;
      held = clampYaw(drag.from + dx * 0.008);
    };
    const onUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved && e.type === "pointerup") pop();
      drag = null;
      letGo = performance.now();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        held = clampYaw(held + (e.key === "ArrowLeft" ? -12 : 12) * RAD);
        letGo = performance.now();
      } else if (e.key === "Enter" || e.key === " ") pop();
      else return;
      e.preventDefault();
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("keydown", onKey);
    addEventListener(POP_EVENT, pop);
    return () => {
      play(false);
      clearTimeout(first);
      io.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("keydown", onKey);
      removeEventListener(POP_EVENT, pop);
      box.destroy();
    };
  }, [reduced]);

  return (
    <canvas
      ref={canvasRef}
      className="hero-box"
      width={420}
      height={420}
      role={reduced ? "img" : "button"}
      tabIndex={reduced ? undefined : 0}
      aria-label={
        "The Stock The Block box, smiling" +
        (reduced ? "" : ". Drag it or use the arrow keys to turn it, or tap it to open the lid")
      }
    />
  );
}
