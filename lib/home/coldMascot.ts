import { createMascotBox } from "@/lib/stb/box3d";
import { paintMascot } from "@/lib/stb/mascot";
import { clamp01, easeOut, isReduced } from "@/lib/stb/motion";

type Mood = "danger" | "inrange";
interface MascotApi {
  is3D: boolean;
  onLand: (() => void) | null;
  mood(m: Mood): void;
  ice(on: boolean): void;
  mouth(): { x: number; y: number };
  destroy(): void;
}

/** The panel's mascot: 3D unless reduced motion or the renderer fails. */
export function makeColdMascot(host: HTMLElement, panel: HTMLElement): MascotApi {
  const svg = host.querySelector<SVGSVGElement>("svg");
  let mood: Mood = "danger",
    faceFrom: Mood = "danger",
    faceT0 = -1e9;
  let kick = () => {};
  const api: MascotApi = {
    is3D: false,
    onLand: null,
    mood(mIn) {
      const m: Mood = mIn === "danger" ? "danger" : "inrange";
      if (m === mood) return;
      faceFrom = mood;
      mood = m;
      faceT0 = performance.now();
      host.classList.toggle("is-danger", m === "danger");
      paintMascot(svg, m);
      kick();
    },
    ice() {},
    mouth: () => ({ x: 0, y: 0 }),
    destroy() {},
  };
  if (isReduced()) return api;

  const SCALE = 1.3;
  const canvas = document.createElement("canvas");
  let box: ReturnType<typeof createMascotBox>;
  try {
    host.appendChild(canvas);
    box = createMascotBox(canvas, {
      reduced: false,
      varsFrom: canvas,
      face: "mid",
      coat: true,
      probe: "pocket",
      lidThick: 0.012,
      frameY: -0.1,
    });
    box.render({ yaw: 0, lid: 0, scale: SCALE, face: { from: mood, to: mood, t: 1 } });
  } catch {
    canvas.remove();
    return api;
  }
  host.classList.add("is-3d");
  api.is3D = true;

  const YAW = (15 * Math.PI) / 180,
    PERIOD = 6000,
    LID_OPEN = (50 * Math.PI) / 180;
  const ICE_TOP = 1.55,
    ICE_REST = -0.52;
  const t0 = performance.now();
  let raf = 0,
    visible = false,
    lid = 0,
    iceY: number | null = null;
  let seq: { on: boolean; t0: number; lid0: number; ice0: number; landed: boolean } | null = null;
  /* Falls under "gravity" and lands with one small bounce. */
  function drop(e: number, from: number) {
    const fall = clamp01((e - 160) / 460);
    if (fall < 1) return from + (ICE_REST - from) * fall * fall;
    const b = clamp01((e - 620) / 160);
    return ICE_REST + 0.09 * Math.sin(Math.PI * b) * (1 - b);
  }
  /* Lid lifts (0-240ms), the pack drops in or climbs out (160-680ms), the
     lid settles shut (700-960ms). A re-toggle mid-flight starts from where
     everything is. */
  function step(now: number) {
    const s = seq!,
      e = now - s.t0;
    lid =
      e < 700
        ? s.lid0 + (LID_OPEN - s.lid0) * easeOut(clamp01(e / 240))
        : LID_OPEN * (1 - easeOut(clamp01((e - 700) / 260)));
    const k = clamp01((e - 160) / 520);
    iceY = s.on ? drop(e, s.ice0) : s.ice0 + (ICE_TOP - s.ice0) * k * k;
    if (s.on && !s.landed && e >= 620) {
      s.landed = true;
      api.onLand?.();
    }
    if (e >= 960) {
      lid = 0;
      if (!s.on) iceY = null;
      seq = null;
    }
  }
  function frame(now: number) {
    raf = 0;
    if (seq) step(now);
    box.render({
      scale: SCALE,
      yaw: YAW * Math.sin(((now - t0) / PERIOD) * Math.PI * 2),
      lid,
      face: { from: faceFrom, to: mood, t: clamp01((now - faceT0) / 250) },
      iceY,
    });
    if (visible) raf = requestAnimationFrame(frame);
  }
  kick = () => {
    if (visible && !raf) raf = requestAnimationFrame(frame);
  };
  api.ice = (on) => {
    seq = {
      on,
      t0: performance.now(),
      lid0: lid,
      ice0: iceY === null ? ICE_TOP : iceY,
      landed: false,
    };
    kick();
  };
  api.mouth = () => {
    /* where the frost bursts from, in panel coordinates */
    const r = canvas.getBoundingClientRect(),
      pr = panel.getBoundingClientRect();
    return { x: r.left - pr.left + r.width / 2, y: r.top - pr.top + r.height * 0.4 };
  };
  let io: IntersectionObserver | null = null;
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver((es) => {
      visible = es[es.length - 1].isIntersecting;
      if (visible) kick();
    });
    io.observe(host);
  } else {
    visible = true;
    kick();
  }
  api.destroy = () => {
    io?.disconnect();
    cancelAnimationFrame(raf);
    raf = 0;
    visible = false;
    box.destroy();
    canvas.remove();
    host.classList.remove("is-3d");
  };
  return api;
}
