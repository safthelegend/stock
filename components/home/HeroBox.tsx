"use client";

import { createMascotBox, flightItems, initScrollScrub, type Flight } from "@/lib/stb/box3d";
import { SCRUB_LENGTH_VH, clamp01, sub } from "@/lib/stb/motion";
import { onThemeChange } from "@/lib/stb/theme";
import { useMotion } from "@/lib/stb/useMotion";
import { useEffect, useRef } from "react";

const MAX_YAW = (45 * Math.PI) / 180; /* clamped. no full spin. */
const STEP = (9 * Math.PI) / 180; /* keyboard increment */
const SETTLE_MS = 800;
const SCROLL_YAW = (18 * Math.PI) / 180;
const scrollYaw = (p: number) => (-1 + 2 * clamp01(p)) * SCROLL_YAW;
const AUTO_AMP = (14 * Math.PI) / 180;
const AUTO_PERIOD = 9000;

const HERO_ITEMS: Flight[] = [
  {
    kind: "apple",
    from: [-0.25, 0.1, 0.15],
    to: [-1.24, 0.98, 0.4],
    size: 0.34,
    spin: -0.5,
    at: 0.22,
  },
  {
    kind: "banana",
    from: [-0.05, 0.1, 0.12],
    to: [-0.58, 1.6, 0.2],
    size: 0.4,
    spin: 0.7,
    at: 0.29,
  },
  { kind: "apple", from: [0.12, 0.1, 0.12], to: [0.58, 1.6, 0.2], size: 0.3, spin: 0.45, at: 0.36 },
  {
    kind: "banana",
    from: [0.28, 0.1, 0.15],
    to: [1.24, 0.95, 0.4],
    size: 0.42,
    spin: -0.7,
    at: 0.43,
  },
];
export default function HeroBox() {
  const { reduced } = useMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = canvas?.closest<HTMLElement>("#heropin");
    const sticky = canvas?.closest<HTMLElement>("#top");
    if (!canvas || !section || !sticky) return;
    const hint = hintRef.current;
    /* Colours are read off the canvas (the cover's green palette). */
    let box: ReturnType<typeof createMascotBox>;
    try {
      box = createMascotBox(canvas, { reduced, varsFrom: canvas });
    } catch {
      return;
    }

    if (reduced) {
      canvas.removeAttribute("tabindex");
      const paintStatic = () => {
        box.resize();
        box.render({ lid: 0, yaw: 0 });
      };
      paintStatic();
      addEventListener("resize", paintStatic, { passive: true });
      const offTheme = onThemeChange(paintStatic);
      return () => {
        removeEventListener("resize", paintStatic);
        offTheme();
        box.destroy();
      };
    }

    const heroItems = (p: number) => flightItems(HERO_ITEMS, p);

    let progress = 0,
      yaw = 0,
      offset = 0,
      target = 0;
    let dragging = false,
      dragStartX = 0,
      dragStartOffset = 0;
    let releasedAt = 0,
      releasedFrom = 0,
      settling = false;
    let armed = false,
      interacted = false,
      autoStart = 0;

    const clampOffset = (v: number) => {
      const base = scrollYaw(1),
        lo = -MAX_YAW - base,
        hi = MAX_YAW - base;
      return v < lo ? lo : v > hi ? hi : v;
    };
    function autoTarget(now: number) {
      if (!autoStart) autoStart = now;
      const t = (now - autoStart) / AUTO_PERIOD;
      return clampOffset(Math.sin(t * Math.PI * 2) * AUTO_AMP * clamp01(t * 2));
    }
    function arm() {
      if (armed) return;
      armed = true;
      canvas!.style.cursor = "grab";
      canvas!.setAttribute("tabindex", "0");
      if (hint && !interacted) hint.classList.add("on");
    }
    function disarm() {
      if (!armed) return;
      armed = false;
      autoStart = 0;
      canvas!.style.cursor = "";
      canvas!.removeAttribute("tabindex");
      if (hint) hint.classList.remove("on");
    }
    function usedIt() {
      if (interacted) return;
      interacted = true;
      autoStart = 0;
      if (hint) hint.classList.add("gone");
    }

    /* ---- mouse ---- */
    const onMouseDown = (e: MouseEvent) => {
      if (!armed) return;
      dragging = true;
      settling = false;
      dragStartX = e.clientX;
      dragStartOffset = offset;
      canvas.style.cursor = "grabbing";
      usedIt();
      e.preventDefault();
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!dragging) return;
      target = clampOffset(dragStartOffset + (e.clientX - dragStartX) * 0.006);
    };
    const onMouseUp = () => {
      if (!dragging) return;
      dragging = false;
      canvas.style.cursor = armed ? "grab" : "";
      releasedFrom = target;
      releasedAt = performance.now();
      settling = true;
    };
    /* ---- touch: only a clearly horizontal gesture is captured ---- */
    let tId: number | null = null,
      tx0 = 0,
      ty0 = 0,
      tClaimed = false;
    const onTouchStart = (e: TouchEvent) => {
      if (!armed || e.touches.length !== 1) return;
      const t = e.touches[0];
      tId = t.identifier;
      tx0 = t.clientX;
      ty0 = t.clientY;
      tClaimed = false;
      dragStartOffset = offset;
      settling = false;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (tId === null) return;
      let t: Touch | null = null;
      for (let i = 0; i < e.touches.length; i++)
        if (e.touches[i].identifier === tId) t = e.touches[i];
      if (!t) return;
      const dx = t.clientX - tx0,
        dy = t.clientY - ty0;
      if (!tClaimed) {
        if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          tClaimed = true;
          dragging = true;
          usedIt();
        } else if (Math.abs(dy) > 8) {
          tId = null;
          return;
        } else return;
      }
      target = clampOffset(dragStartOffset + dx * 0.006);
      if (e.cancelable) e.preventDefault();
    };
    const endTouch = () => {
      if (tId === null) return;
      tId = null;
      if (tClaimed) {
        dragging = false;
        releasedFrom = target;
        releasedAt = performance.now();
        settling = true;
      }
      tClaimed = false;
    };
    /* ---- keyboard (on the canvas only) ---- */
    const onKey = (e: KeyboardEvent) => {
      if (!armed) return;
      if (e.key === "ArrowLeft") target = clampOffset(target - STEP);
      else if (e.key === "ArrowRight") target = clampOffset(target + STEP);
      else return;
      settling = false;
      usedIt();
      e.preventDefault();
    };
    const onBlur = () => {
      if (!dragging) {
        releasedFrom = target;
        releasedAt = performance.now();
        settling = true;
      }
    };

    canvas.addEventListener("mousedown", onMouseDown);
    addEventListener("mousemove", onMouseMove, { passive: true });
    addEventListener("mouseup", onMouseUp, { passive: true });
    canvas.addEventListener("touchstart", onTouchStart, { passive: true });
    canvas.addEventListener("touchmove", onTouchMove, { passive: false });
    canvas.addEventListener("touchend", endTouch, { passive: true });
    canvas.addEventListener("touchcancel", endTouch, { passive: true });
    canvas.addEventListener("keydown", onKey);
    canvas.addEventListener("blur", onBlur);

    const scrub = initScrollScrub({
      section,
      sticky,
      scrollLength: SCRUB_LENGTH_VH,
      onProgress(p) {
        progress = p;
        if (p >= 1) arm();
        else {
          disarm();
          target = 0;
        }
        if (settling && !dragging) {
          const t = (performance.now() - releasedAt) / SETTLE_MS;
          if (t >= 1) {
            settling = false;
            target = 0;
          } else target = releasedFrom * (1 - (1 - Math.pow(1 - t, 3)));
        } else if (armed && !interacted && !dragging) {
          target = autoTarget(performance.now());
        }
        offset += (target - offset) * 0.18;
        if (Math.abs(target - offset) < 0.0002) offset = target;
        yaw = scrollYaw(progress) + offset;
        box.render({
          lid: box.lidAngle(progress),
          yaw,
          shine: sub(progress, 0.15, 0.45),
          shineWidth: 0.6,
          items: heroItems(progress),
        });
      },
    });
    const offTheme = onThemeChange(() =>
      box.render({ lid: box.lidAngle(progress), yaw, items: heroItems(progress) }),
    );

    return () => {
      offTheme();
      scrub.stop();
      box.destroy();
      canvas.removeEventListener("mousedown", onMouseDown);
      removeEventListener("mousemove", onMouseMove);
      removeEventListener("mouseup", onMouseUp);
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove", onTouchMove);
      canvas.removeEventListener("touchend", endTouch);
      canvas.removeEventListener("touchcancel", endTouch);
      canvas.removeEventListener("keydown", onKey);
      canvas.removeEventListener("blur", onBlur);
      canvas.removeAttribute("tabindex");
      canvas.style.cursor = "";
      hint?.classList.remove("on", "gone");
    };
  }, [reduced]);

  return (
    <div id="heroBoxWrap">
      <canvas
        ref={canvasRef}
        id="heroBox"
        width={420}
        height={420}
        role="img"
        aria-label="Stock The Block mascot: an insulated delivery box with a smiling face. Its lid opens as you scroll. Once fully open you can drag it, or use the left and right arrow keys while it is focused, to turn it."
      />
      {!reduced && (
        <p ref={hintRef} id="heroBoxHint" aria-hidden="true">
          drag to turn · ← →
        </p>
      )}
    </div>
  );
}
