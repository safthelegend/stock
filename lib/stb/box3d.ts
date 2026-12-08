import { CM_COAT, CM_FACE, cmFaceUV } from "./mascot";
import { SCRUB_LENGTH_VH, clamp01, getVar } from "./motion";

type P2 = [number, number];
type P3 = [number, number, number];
/** A projected point: screen x, y (device px) and view depth. */
type SP = [number, number, number];

export const BOX = {
  W: 1.6,
  H: 1.2,
  D: 1.2,
  LID: 0.08,
  Y: -0.45,
  FOV: 35,
  CAM: [0, 0.85, 5.1] as P3,
  MAX_LID_DEG: 60,
  LID_DONE: 0.7,
} as const;

/** The mid-page container's settings (site.js MID): shut lid, shine + zoom. */
export const MID = {
  YAW: (8 * Math.PI) / 180,
  SCALE_MAX: 1.5,
  FRAME_Y: -0.15,
  SHINE_WIDTH: 0.2,
} as const;

export type FaceKey = "inrange" | "danger";
export interface BoxItem {
  kind: "apple" | "banana";
  p: P3;
  size: number;
  rot?: number;
}
export interface BoxState {
  /** lid angle in radians (0 = shut) */
  lid?: number;
  yaw?: number;
  /** screen-space zoom about the canvas centre */
  scale?: number;
  /** 0..1 position of the specular sweep, or null for none */
  shine?: number | null;
  shineWidth?: number;
  /** the "mid" face crossfade (opts.face === "mid") */
  face?: { from: FaceKey; to: FaceKey; t: number };
  /** ice pack height in box space, or null for none */
  iceY?: number | null;
  items?: BoxItem[];
}
export interface MascotBoxOptions {
  /** no blink loop */
  reduced?: boolean;
  /** read the theme colours from this element instead of <html> */
  varsFrom?: Element;
  /** "mid": the lab-coat face (CM_FACE) with a crossfade */
  face?: "mid";
  /** the lab coat on the front and side panels */
  coat?: boolean;
  /** the probe clipped in the chest pocket */
  probe?: "pocket";
  lidThick?: number;
  /** vertical nudge, in fractions of the canvas height, before scale */
  frameY?: number;
  /** fixed CSS-pixel line width */
  lineWidth?: number;
}
export interface MascotBox {
  render(state?: BoxState): void;
  resize(): void;
  /** scroll progress -> lid angle: eases out to a hard stop at LID_DONE */
  lidAngle(p: number): number;
  destroy(): void;
}

interface FaceDef {
  v: P3[];
  n: P3;
  face?: boolean;
  top?: boolean;
}

type Poly =
  | {
      kind: "face";
      sv: SP[];
      depth: number;
      front: boolean;
      n: P3;
      isFace: boolean;
      coatSide: boolean;
    }
  | { kind: "lid"; sv: SP[]; depth: number; front: boolean; n: P3 }
  | { kind: "hinge"; sv: SP[]; depth: number }
  | {
      kind: "seg";
      sv: SP[];
      depth: number;
      colour: string;
      w: number;
      solid?: boolean;
      outline?: string;
      ow?: number;
      glint?: boolean;
    }
  | { kind: "pocket"; sv: SP[]; depth: number }
  | { kind: "ice"; sv: SP[]; depth: number; top: boolean; front: boolean }
  | {
      kind: "item";
      item: BoxItem["kind"];
      x: number;
      y: number;
      depth: number;
      s: number;
      rot: number;
    };

export function lidAngle(p: number): number {
  let t = p / BOX.LID_DONE;
  if (t > 1) t = 1;
  if (t < 0) t = 0;
  const eased = 1 - Math.pow(1 - t, 3);
  return (eased * BOX.MAX_LID_DEG * Math.PI) / 180;
}

export function createMascotBox(canvas: HTMLCanvasElement, opts: MascotBoxOptions = {}): MascotBox {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  const varsFrom = opts.varsFrom;
  const gv = varsFrom
    ? (n: string) => getComputedStyle(varsFrom).getPropertyValue(n).trim()
    : (n: string) => getVar(n);
  const hw = BOX.W / 2,
    hh = BOX.H / 2,
    hd = BOX.D / 2;

  /* Body without its top face: the lid is that face. */
  const BODY: FaceDef[] = [
    {
      v: [
        [-hw, -hh, hd],
        [hw, -hh, hd],
        [hw, hh, hd],
        [-hw, hh, hd],
      ],
      n: [0, 0, 1],
      face: true,
    },
    {
      v: [
        [hw, -hh, -hd],
        [-hw, -hh, -hd],
        [-hw, hh, -hd],
        [hw, hh, -hd],
      ],
      n: [0, 0, -1],
    },
    {
      v: [
        [-hw, -hh, -hd],
        [-hw, -hh, hd],
        [-hw, hh, hd],
        [-hw, hh, -hd],
      ],
      n: [-1, 0, 0],
    },
    {
      v: [
        [hw, -hh, hd],
        [hw, -hh, -hd],
        [hw, hh, -hd],
        [hw, hh, hd],
      ],
      n: [1, 0, 0],
    },
    {
      v: [
        [-hw, -hh, -hd],
        [hw, -hh, -hd],
        [hw, -hh, hd],
        [-hw, -hh, hd],
      ],
      n: [0, -1, 0],
    },
  ];
  /* Lid, in hinge-local space (hinge = origin, along the rear top edge). */
  const L = typeof opts.lidThick === "number" ? opts.lidThick : BOX.LID;
  const LID: FaceDef[] = [
    {
      v: [
        [-hw, 0, BOX.D],
        [hw, 0, BOX.D],
        [hw, L, BOX.D],
        [-hw, L, BOX.D],
      ],
      n: [0, 0, 1],
    },
    {
      v: [
        [hw, 0, 0],
        [-hw, 0, 0],
        [-hw, L, 0],
        [hw, L, 0],
      ],
      n: [0, 0, -1],
    },
    {
      v: [
        [-hw, L, 0],
        [-hw, L, BOX.D],
        [hw, L, BOX.D],
        [hw, L, 0],
      ],
      n: [0, 1, 0],
    },
    {
      v: [
        [-hw, 0, BOX.D],
        [-hw, 0, 0],
        [hw, 0, 0],
        [hw, 0, BOX.D],
      ],
      n: [0, -1, 0],
    },
    {
      v: [
        [-hw, 0, 0],
        [-hw, 0, BOX.D],
        [-hw, L, BOX.D],
        [-hw, L, 0],
      ],
      n: [-1, 0, 0],
    },
    {
      v: [
        [hw, 0, BOX.D],
        [hw, 0, 0],
        [hw, L, 0],
        [hw, L, BOX.D],
      ],
      n: [1, 0, 0],
    },
  ];

  const pitch = Math.atan2(BOX.CAM[1], BOX.CAM[2]);
  const cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  let W = 0,
    Hpx = 0,
    dpr = 1,
    focal = 1;

  function resize() {
    const r = canvas.getBoundingClientRect();
    const cssW = Math.max(1, Math.round(r.width));
    const cssH = Math.max(1, Math.round(r.width)); /* square */
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.height = cssH + "px";
    W = canvas.width;
    Hpx = canvas.height;
    focal = Hpx / 2 / Math.tan((BOX.FOV * Math.PI) / 180 / 2);
  }

  let scale = 1;
  const frameY = typeof opts.frameY === "number" ? opts.frameY : 0;
  function project(p: P3, yaw: number): SP {
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw);
    let x = p[0] * cy + p[2] * sy;
    let z = -p[0] * sy + p[2] * cy;
    let y = p[1] + BOX.Y;
    x -= BOX.CAM[0];
    y -= BOX.CAM[1];
    z -= BOX.CAM[2];
    const yv = y * cp - z * sp;
    const zv = y * sp + z * cp;
    let d = -zv;
    if (d < 0.05) d = 0.05;
    return [
      W / 2 + (scale * focal * x) / d,
      Hpx / 2 + scale * (frameY * Hpx - (focal * yv) / d),
      d,
    ];
  }
  function rotYaw(n: P3, yaw: number): P3 {
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw);
    return [n[0] * cy + n[2] * sy, n[1], -n[0] * sy + n[2] * cy];
  }
  function lidPoint(p: P3, a: number): P3 {
    const ca = Math.cos(a),
      sa = Math.sin(a);
    return [p[0], 0.6 + (p[1] * ca + p[2] * sa), -hd + (-p[1] * sa + p[2] * ca)];
  }
  function lidNormal(n: P3, a: number): P3 {
    const ca = Math.cos(a),
      sa = Math.sin(a);
    return [n[0], n[1] * ca + n[2] * sa, -n[1] * sa + n[2] * ca];
  }
  function quadAt(quad: SP[], u: number, v: number): P2 {
    const tl = quad[3],
      tr = quad[2],
      bl = quad[0];
    return [
      tl[0] + u * (tr[0] - tl[0]) + v * (bl[0] - tl[0]),
      tl[1] + u * (tr[1] - tl[1]) + v * (bl[1] - tl[1]),
    ];
  }

  /* Chevron eyes and the orange smile, in the old 512-unit face space. */
  function drawFace(
    c: CanvasRenderingContext2D,
    quad: SP[],
    blinking: boolean,
    stroke: string,
    accent: string,
  ) {
    const k = 512;
    function line(pts: P2[]) {
      c.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const s = quadAt(quad, pts[i][0] / k, pts[i][1] / k);
        if (i === 0) c.moveTo(s[0], s[1]);
        else c.lineTo(s[0], s[1]);
      }
      c.stroke();
    }
    const span = Math.hypot(quad[2][0] - quad[3][0], quad[2][1] - quad[3][1]);
    c.lineWidth = Math.max(1, span * (26 / k));
    c.lineCap = "round";
    c.lineJoin = "round";
    c.strokeStyle = stroke;
    if (blinking) {
      line([
        [110, 295],
        [220, 295],
      ]);
      line([
        [292, 295],
        [402, 295],
      ]);
    } else {
      line([
        [110, 320],
        [165, 258],
        [220, 320],
      ]);
      line([
        [292, 320],
        [347, 258],
        [402, 320],
      ]);
    }
    c.strokeStyle = accent;
    const seg: P2[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12,
        mt = 1 - t;
      seg.push([
        mt * mt * 192 + 2 * mt * t * 256 + t * t * 320,
        mt * mt * 372 + 2 * mt * t * 422 + t * t * 372,
      ]);
    }
    line(seg);
  }

  function drawMidFace(
    c: CanvasRenderingContext2D,
    quad: SP[],
    faceIn: BoxState["face"],
    stroke: string,
    accent: string,
  ) {
    const face = faceIn || { from: "inrange" as FaceKey, to: "inrange" as FaceKey, t: 1 };
    const t = clamp01(face.t);
    const sq = 1 - 0.1 * Math.sin(Math.PI * t),
      sx = 1 + 0.04 * Math.sin(Math.PI * t);
    const span = Math.hypot(quad[2][0] - quad[3][0], quad[2][1] - quad[3][1]);
    function stroke512(pts: P2[]) {
      c.beginPath();
      pts.forEach((q, i) => {
        const uv = cmFaceUV(q),
          s = quadAt(quad, 0.5 + (uv[0] - 0.5) * sx, 0.29 + (uv[1] - 0.29) * sq);
        if (i) c.lineTo(s[0], s[1]);
        else c.moveTo(s[0], s[1]);
      });
      c.stroke();
    }
    c.lineWidth = Math.max(1, span * (CM_FACE.w / 512));
    c.lineCap = "round";
    c.lineJoin = "round";
    (
      [
        [face.from, 1 - t],
        [face.to, t],
      ] as [FaceKey, number][]
    ).forEach(([key, alpha]) => {
      if (!(alpha > 0.001) || !CM_FACE.eyes[key]) return;
      c.globalAlpha = alpha;
      c.strokeStyle = stroke;
      CM_FACE.eyes[key].forEach(stroke512);
      c.strokeStyle = accent;
      stroke512(CM_FACE.mouth[key]);
    });
    c.globalAlpha = 1;
  }

  function drawCoat(c: CanvasRenderingContext2D, quad: SP[], isFront: boolean, lw: number) {
    const C = CM_COAT;
    function shape(pts: P2[], fillCol: string) {
      c.beginPath();
      pts.forEach((q, i) => {
        const s = quadAt(quad, q[0], q[1]);
        if (i) c.lineTo(s[0], s[1]);
        else c.moveTo(s[0], s[1]);
      });
      c.closePath();
      c.fillStyle = fillCol;
      c.fill();
      c.stroke();
    }
    c.lineWidth = lw;
    c.lineJoin = "round";
    c.lineCap = "round";
    c.strokeStyle = C.green;
    shape(
      [
        [-0.02, C.top],
        [1.02, C.top],
        [1.02, 1.02],
        [-0.02, 1.02],
      ],
      isFront ? C.white : C.sideWhite,
    );
    if (!isFront) return;
    shape(C.collar, C.green);
    C.lapels.forEach((l) => shape(l, C.white));
    shape(C.badge, C.orange);
  }

  /* Probe in the chest pocket, its cable round the right-hand side. */
  const uvToWorld = (u: number, v: number, dz: number): P3 => [
    -hw + u * BOX.W,
    hh - v * BOX.H,
    hd + dz,
  ];
  const POCKET = (() => {
    const c: P3[] = [
      uvToWorld(0.8, 0.88, 0.03),
      uvToWorld(0.8, 1.0, 0.06),
      [hw - 0.08, -hh + 0.02, hd + 0.08],
      [hw + 0.08, -hh + 0.06, 0.34],
      [hw + 0.1, -0.42, -0.1],
      [hw + 0.06, -0.3, -hd + 0.06],
      [0.62, -0.16, -hd - 0.08],
      [0.42, -0.1, -hd],
    ];
    const out: P3[] = [];
    for (let i = 0; i < c.length - 1; i++) {
      /* Catmull-Rom through the control points */
      const p0 = c[Math.max(0, i - 1)],
        p1 = c[i],
        p2 = c[i + 1],
        p3 = c[Math.min(c.length - 1, i + 2)];
      for (let j = 0; j < 5; j++) {
        const t = j / 5,
          t2 = t * t,
          t3 = t2 * t;
        out.push(
          [0, 1, 2].map(
            (d) =>
              0.5 *
              (2 * p1[d] +
                (-p0[d] + p2[d]) * t +
                (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 +
                (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3),
          ) as P3,
        );
      }
    }
    out.push(c[c.length - 1]);
    return {
      cable: out,
      tip: [
        uvToWorld(CM_COAT.tip[0][0], CM_COAT.tip[0][1], 0.035),
        uvToWorld(CM_COAT.tip[1][0], CM_COAT.tip[1][1], 0.035),
      ] as P3[],
      pocket: CM_COAT.pocket.map((q) => uvToWorld(q[0], q[1], 0.04)),
    };
  })();
  function pushPocketProbe(polys: Poly[], yaw: number, lw: number) {
    const pts = POCKET.cable.map((p) => project(p, yaw)),
      C = CM_COAT;
    for (let i = 0; i < pts.length - 1; i++) {
      const front = POCKET.cable[i][2] > hd - 0.02 && POCKET.cable[i + 1][2] > hd - 0.02;
      polys.push({
        kind: "seg",
        sv: [pts[i], pts[i + 1]],
        depth: (pts[i][2] + pts[i + 1][2]) / 2 - (front ? 0.5 : 0.03),
        colour: C.cable,
        w: lw * 2.6,
        solid: true,
      });
    }
    const t0 = project(POCKET.tip[0], yaw),
      t1 = project(POCKET.tip[1], yaw);
    polys.push({
      kind: "seg",
      sv: [t0, t1],
      depth: (t0[2] + t1[2]) / 2 - 0.52,
      colour: C.steel,
      w: lw * 2.8,
      outline: C.green,
      ow: lw * 4.4,
      glint: true,
    });
    const pk = POCKET.pocket.map((p) => project(p, yaw));
    polys.push({ kind: "pocket", sv: pk, depth: (pk[0][2] + pk[2][2]) / 2 - 0.54 });
  }
  const ICE = { w: 0.44, h: 0.08, d: 0.3 };
  function pushIce(polys: Poly[], yaw: number, cy: number) {
    const x = ICE.w,
      y = ICE.h,
      z = ICE.d,
      zc = 0.08;
    const F6: FaceDef[] = [
      {
        v: [
          [-x, y, -z],
          [-x, y, z],
          [x, y, z],
          [x, y, -z],
        ],
        n: [0, 1, 0],
        top: true,
      },
      {
        v: [
          [-x, -y, z],
          [x, -y, z],
          [x, y, z],
          [-x, y, z],
        ],
        n: [0, 0, 1],
      },
      {
        v: [
          [x, -y, -z],
          [-x, -y, -z],
          [-x, y, -z],
          [x, y, -z],
        ],
        n: [0, 0, -1],
      },
      {
        v: [
          [-x, -y, -z],
          [-x, -y, z],
          [-x, y, z],
          [-x, y, -z],
        ],
        n: [-1, 0, 0],
      },
      {
        v: [
          [x, -y, z],
          [x, -y, -z],
          [x, y, -z],
          [x, y, z],
        ],
        n: [1, 0, 0],
      },
    ];
    F6.forEach((f) => {
      const v = f.v.map((p) => [p[0], p[1] + cy, p[2] + zc] as P3);
      const sv = v.map((p) => project(p, yaw));
      polys.push({
        kind: "ice",
        top: !!f.top,
        sv,
        depth: (sv[0][2] + sv[1][2] + sv[2][2] + sv[3][2]) / 4 - 0.01,
        front: facingPts(v, rotYaw(f.n, yaw), yaw),
      });
    });
  }

  /* Blink every 5-7 s (not under reduced motion). */
  let blink = false,
    blinkTimer: ReturnType<typeof setTimeout> | undefined,
    blinkOff: ReturnType<typeof setTimeout> | undefined;
  if (!opts.reduced) {
    const blinkLoop = () => {
      blinkTimer = setTimeout(
        () => {
          blink = true;
          blinkOff = setTimeout(() => {
            blink = false;
          }, 140);
          blinkLoop();
        },
        5000 + Math.random() * 2000,
      );
    };
    blinkLoop();
  }

  /* Discrete shades: front/top lit, sides a step darker, inside darkest. */
  function shadeFor(n: P3, front: boolean, fill: string, side: string, inner: string) {
    if (!front) return inner;
    const ax = Math.abs(n[0]),
      ay = Math.abs(n[1]),
      az = Math.abs(n[2]);
    if (ax > az && ax > ay) return side;
    if (ay >= ax && ay >= az) return n[1] > 0 ? fill : side;
    return fill;
  }

  function paintContactShadow(c: CanvasRenderingContext2D, yaw: number, colour: string) {
    if (!colour || colour === "transparent") return;
    const q = (
      [
        [-hw, -hh, -hd],
        [hw, -hh, -hd],
        [hw, -hh, hd],
        [-hw, -hh, hd],
      ] as P3[]
    ).map((p) => project(p, yaw));
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (let i = 0; i < 4; i++) {
      if (q[i][0] < minX) minX = q[i][0];
      if (q[i][0] > maxX) maxX = q[i][0];
      if (q[i][1] < minY) minY = q[i][1];
      if (q[i][1] > maxY) maxY = q[i][1];
    }
    const cx = (minX + maxX) / 2,
      cy = maxY - (maxY - minY) * 0.15;
    const rx = (maxX - minX) * 0.62,
      ry = (maxY - minY) * 0.42;
    if (!(rx > 0) || !(ry > 0)) return;
    c.save();
    c.translate(cx, cy);
    c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, colour);
    g.addColorStop(0.55, colour);
    g.addColorStop(1, "transparent");
    c.globalAlpha = 0.9;
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, rx, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  /* The specular sweep: a soft diagonal band, lower-left to upper-right. */
  function paintShine(c: CanvasRenderingContext2D, t: number, width: number, colour: string) {
    const diag = Math.hypot(W, Hpx);
    const cc = -0.35 + t * 1.7;
    const ux = 0.7071,
      uy = -0.7071;
    const cx = W / 2,
      cy = Hpx / 2;
    const px = cx + ux * (cc - 0.5) * diag,
      py = cy + uy * (cc - 0.5) * diag;
    const half = (width * diag) / 2;
    const g = c.createLinearGradient(
      px - ux * half,
      py - uy * half,
      px + ux * half,
      py + uy * half,
    );
    g.addColorStop(0, "transparent");
    g.addColorStop(0.5, colour);
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.fill();
  }

  function pushItems(polys: Poly[], yaw: number, items: BoxItem[]) {
    for (const it of items) {
      const pr = project(it.p, yaw);
      polys.push({
        kind: "item",
        item: it.kind,
        x: pr[0],
        y: pr[1],
        depth: pr[2],
        s: (scale * focal * it.size) / pr[2],
        rot: it.rot || 0,
      });
    }
  }
  function drawItem(
    c: CanvasRenderingContext2D,
    pl: Extract<Poly, { kind: "item" }>,
    edge: string,
    strokeW: number,
  ) {
    const R = pl.s / 2;
    c.save();
    c.translate(pl.x, pl.y);
    c.rotate(pl.rot);
    c.lineWidth = strokeW * 0.85;
    c.strokeStyle = edge;
    if (pl.item === "banana") {
      c.beginPath();
      c.moveTo(-R * 0.95, -R * 0.3);
      c.quadraticCurveTo(0, R * 1.62, R * 0.95, -R * 0.45);
      c.quadraticCurveTo(0, R * 0.78, -R * 0.95, -R * 0.3);
      c.closePath();
      c.fillStyle = "#F2C14E";
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(R * 0.93, -R * 0.44);
      c.lineTo(R * 1.1, -R * 0.66);
      c.lineWidth = strokeW * 1.4;
      c.stroke();
    } else {
      c.beginPath();
      c.moveTo(0, -R * 0.62);
      c.bezierCurveTo(R * 0.55, -R * 1.05, R * 1.15, -R * 0.45, R * 0.92, R * 0.25);
      c.bezierCurveTo(R * 0.75, R * 0.85, R * 0.3, R * 1.0, 0, R * 0.82);
      c.bezierCurveTo(-R * 0.3, R * 1.0, -R * 0.75, R * 0.85, -R * 0.92, R * 0.25);
      c.bezierCurveTo(-R * 1.15, -R * 0.45, -R * 0.55, -R * 1.05, 0, -R * 0.62);
      c.closePath();
      c.fillStyle = "#D9534F";
      c.fill();
      c.stroke();
      c.beginPath();
      c.arc(-R * 0.38, -R * 0.1, R * 0.26, Math.PI * 1.05, Math.PI * 1.55);
      c.strokeStyle = "rgba(255,255,255,0.55)";
      c.lineWidth = strokeW * 0.9;
      c.stroke();
      c.strokeStyle = edge;
      c.beginPath();
      c.moveTo(0, -R * 0.6);
      c.quadraticCurveTo(R * 0.04, -R * 0.95, R * 0.18, -R * 1.12);
      c.lineWidth = strokeW;
      c.stroke();
      c.beginPath();
      c.moveTo(R * 0.1, -R * 0.86);
      c.quadraticCurveTo(R * 0.55, -R * 1.36, R * 0.9, -R * 0.98);
      c.quadraticCurveTo(R * 0.46, -R * 0.66, R * 0.1, -R * 0.86);
      c.closePath();
      c.fillStyle = gv("--brand") || "#2E5A22";
      c.fill();
      c.lineWidth = strokeW * 0.6;
      c.stroke();
    }
    c.restore();
  }

  function facingPts(v: P3[], n: P3, yaw: number): boolean {
    let c0 = 0,
      c1 = 0,
      c2 = 0;
    for (const p of v) {
      c0 += p[0];
      c1 += p[1];
      c2 += p[2];
    }
    c0 /= v.length;
    c1 /= v.length;
    c2 /= v.length;
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw);
    const wx = c0 * cy + c2 * sy,
      wz = -c0 * sy + c2 * cy,
      wy = c1 + BOX.Y;
    const view = [wx - BOX.CAM[0], wy - BOX.CAM[1], wz - BOX.CAM[2]];
    return n[0] * view[0] + n[1] * view[1] + n[2] * view[2] < 0;
  }
  const facing = (v: P3[], n: P3, yaw: number) => facingPts(v, rotYaw(n, yaw), yaw);

  function tracePath(c: CanvasRenderingContext2D, sv: SP[]) {
    c.beginPath();
    c.moveTo(sv[0][0], sv[0][1]);
    for (let k = 1; k < sv.length; k++) c.lineTo(sv[k][0], sv[k][1]);
    c.closePath();
  }

  function render(state: BoxState = {}) {
    const c = ctx!;
    if (!W || !Hpx) resize();
    const a = state.lid || 0;
    const yaw = state.yaw || 0;
    scale = state.scale || 1;
    const fill = gv("--mascot-fill") || "#EAF2DE";
    const edge = gv("--mascot-stroke") || "#2E5A22";
    const side = gv("--box-side") || fill;
    const inner = gv("--box-interior") || fill;
    const accent = gv("--accent") || "#E8871E";
    const shineCol = getVar("--box-shine") || "rgba(255,255,255,0.7)";
    const hasShine = typeof state.shine === "number" && state.shine > 0 && state.shine < 1;

    c.clearRect(0, 0, W, Hpx);
    paintContactShadow(c, yaw, getVar("--paper-shadow"));
    const polys: Poly[] = [];

    BODY.forEach((f, i) => {
      const sv = f.v.map((p) => project(p, yaw));
      const front = facing(f.v, f.n, yaw);
      polys.push({
        kind: "face",
        sv,
        depth: (sv[0][2] + sv[1][2] + sv[2][2] + sv[3][2]) / 4,
        front,
        n: rotYaw(f.n, yaw),
        isFace: !!f.face && front,
        coatSide: i === 2 || i === 3,
      });
    });
    LID.forEach((f) => {
      const sv = f.v.map((p) => project(lidPoint(p, a), yaw));
      const front = facingPts(
        f.v.map((p) => lidPoint(p, a)),
        lidNormal(f.n, a),
        yaw,
      );
      polys.push({
        kind: "lid",
        sv,
        depth: (sv[0][2] + sv[1][2] + sv[2][2] + sv[3][2]) / 4,
        front,
        n: rotYaw(lidNormal(f.n, a), yaw),
      });
    });
    /* The hinge (the body's rear top edge), depth-sorted with the rest. */
    const strokeW = opts.lineWidth ? opts.lineWidth * dpr : Math.max(1, Hpx * 0.006 * scale);
    const h1 = project([-hw, hh, -hd], yaw),
      h2 = project([hw, hh, -hd], yaw);
    polys.push({ kind: "hinge", sv: [h1, h2], depth: (h1[2] + h2[2]) / 2 });
    if (opts.probe === "pocket") pushPocketProbe(polys, yaw, strokeW);
    if (typeof state.iceY === "number") pushIce(polys, yaw, state.iceY);
    if (state.items && state.items.length) pushItems(polys, yaw, state.items);

    polys.sort((p, q) => q.depth - p.depth); /* far to near */

    c.lineJoin = "round";
    c.lineCap = "round";
    for (const pl of polys) {
      switch (pl.kind) {
        case "item":
          drawItem(c, pl, edge, strokeW);
          continue;
        case "hinge":
          c.beginPath();
          c.moveTo(pl.sv[0][0], pl.sv[0][1]);
          c.lineTo(pl.sv[1][0], pl.sv[1][1]);
          c.strokeStyle = edge;
          c.lineWidth = opts.lineWidth ? strokeW : strokeW * 1.5;
          c.stroke();
          continue;
        case "seg":
          c.beginPath();
          c.moveTo(pl.sv[0][0], pl.sv[0][1]);
          c.lineTo(pl.sv[1][0], pl.sv[1][1]);
          if (pl.solid) {
            c.strokeStyle = pl.colour;
            c.lineWidth = pl.w;
            c.stroke();
          } else if (pl.outline) {
            c.strokeStyle = pl.outline;
            c.lineWidth = pl.ow!;
            c.stroke();
            c.strokeStyle = pl.colour;
            c.lineWidth = pl.w;
            c.stroke();
          } else {
            c.strokeStyle = pl.colour;
            c.lineWidth = pl.w * dpr;
            c.stroke();
          }
          if (pl.glint) {
            c.strokeStyle = "rgba(255,255,255,0.85)";
            c.lineWidth = Math.max(1, pl.w * dpr * 0.28);
            c.stroke();
          }
          continue;
        case "pocket":
          c.beginPath();
          c.moveTo(pl.sv[0][0], pl.sv[0][1]);
          for (let k = 1; k < pl.sv.length; k++) c.lineTo(pl.sv[k][0], pl.sv[k][1]);
          c.closePath();
          c.fillStyle = CM_COAT.white;
          c.fill();
          c.strokeStyle = CM_COAT.green;
          c.lineWidth = strokeW;
          c.lineJoin = "round";
          c.stroke();
          continue;
        case "ice":
          if (!pl.front) continue;
          tracePath(c, pl.sv);
          c.fillStyle = pl.top ? "#E4F3FF" : "#BFDDF4";
          c.fill();
          c.strokeStyle = "#5F97C2";
          c.lineWidth = strokeW * 0.8;
          c.stroke();
          continue;
      }
      tracePath(c, pl.sv);
      c.fillStyle = shadeFor(pl.n, pl.front, fill, side, inner);
      c.fill();
      if (!pl.front) continue;
      if (hasShine) {
        c.save();
        c.clip();
        paintShine(c, state.shine as number, state.shineWidth || 0.5, shineCol);
        c.restore();
      }
      const isFace = pl.kind === "face" && pl.isFace;
      if (opts.coat && pl.kind === "face" && (pl.isFace || pl.coatSide)) {
        const outline = new Path2D();
        outline.moveTo(pl.sv[0][0], pl.sv[0][1]);
        for (let k = 1; k < pl.sv.length; k++) outline.lineTo(pl.sv[k][0], pl.sv[k][1]);
        outline.closePath();
        c.save();
        c.clip(outline);
        drawCoat(c, pl.sv, isFace, strokeW);
        c.restore();
        tracePath(c, pl.sv);
      }
      c.strokeStyle = edge;
      c.lineWidth = strokeW;
      c.stroke();
      if (isFace) {
        c.save();
        c.clip();
        if (opts.face === "mid") drawMidFace(c, pl.sv, state.face, edge, accent);
        else drawFace(c, pl.sv, blink, edge, accent);
        c.restore();
      }
    }
  }

  resize();
  addEventListener("resize", resize, { passive: true });
  return {
    render,
    resize,
    lidAngle,
    destroy() {
      clearTimeout(blinkTimer);
      clearTimeout(blinkOff);
      removeEventListener("resize", resize);
    },
  };
}

/* ======================================================================
   SCROLL SCRUB
   ====================================================================== */
export interface ScrollScrubOptions {
  /** the scroll budget (its height is set to scrollLength vh) */
  section: HTMLElement;
  /** pinned inside section */
  sticky: HTMLElement;
  onProgress: (p: number) => void;
  /** vh, default SCRUB_LENGTH_VH */
  scrollLength?: number;
}
export interface ScrollScrub {
  progress(): number;
  stop(): void;
}

const STICKY_PROPS = ["position", "top", "min-height", "display", "align-content"] as const;

export function initScrollScrub({
  section,
  sticky,
  onProgress,
  scrollLength,
}: ScrollScrubOptions): ScrollScrub {
  const lengthVh = scrollLength || SCRUB_LENGTH_VH;
  section.style.height = lengthVh + "vh";
  sticky.style.position = "sticky";
  sticky.style.top = "0";
  sticky.style.minHeight = "100vh";
  sticky.style.display = "grid";
  sticky.style.alignContent = "center";

  let dirty = true,
    progress = 0,
    raf = 0,
    stopped = false;
  const mark = () => {
    dirty = true;
  };
  addEventListener("scroll", mark, { passive: true });
  addEventListener("resize", mark, { passive: true });

  function measure() {
    const r = section.getBoundingClientRect();
    const range = r.height - innerHeight;
    const p = range > 0 ? -r.top / range : r.top <= 0 ? 1 : 0;
    progress = clamp01(p);
  }
  function frame() {
    if (stopped) return;
    raf = requestAnimationFrame(frame);
    if (dirty) {
      dirty = false;
      measure();
    }
    onProgress(progress);
  }
  measure();
  raf = requestAnimationFrame(frame);

  return {
    progress: () => progress,
    stop() {
      stopped = true;
      cancelAnimationFrame(raf);
      removeEventListener("scroll", mark);
      removeEventListener("resize", mark);
      section.style.removeProperty("height");
      STICKY_PROPS.forEach((p) => sticky.style.removeProperty(p));
    },
  };
}

/* ======================================================================
   ITEM FLIGHTS (the hero's and the ML page's apples and bananas)
   ====================================================================== */
export interface Flight {
  kind: BoxItem["kind"];
  from: P3;
  to: P3;
  size: number;
  spin: number;
  at: number;
}
export type FlyingItem = BoxItem & { i: number; t: number };
/** Each item rises out of the box, arcs out past the rim to its spot and
    bobs once out. Every position is a pure function of progress p; `span`
    is how much of the scrub each flight takes (hero 0.36). still: the
    finished scene with no bob (reduced motion). */
export function flightItems(
  list: Flight[],
  p: number,
  opts: { still?: boolean; span?: number } = {},
): FlyingItem[] {
  const now = opts.still ? 0 : performance.now(),
    out: FlyingItem[] = [];
  list.forEach((it, j) => {
    const t = opts.still ? 1 : clamp01((p - it.at) / (opts.span ?? 0.36));
    if (t <= 0) return;
    const e = 1 - Math.pow(1 - t, 3),
      u = 1 - e;
    const c: P3 = [
      it.from[0],
      it.to[1] + (it.to[1] > 1.5 ? 0.12 : 0.3),
      (it.from[2] + it.to[2]) / 2,
    ];
    const pos = [0, 1, 2].map(
      (k) => u * u * it.from[k] + 2 * u * e * c[k] + e * e * it.to[k],
    ) as P3;
    if (!opts.still) pos[1] += Math.sin(now / 700 + j * 1.7) * 0.035 * e;
    out.push({
      kind: it.kind,
      p: pos,
      size: it.size * (0.75 + 0.25 * e),
      rot: it.spin * e,
      i: j,
      t,
    });
  });
  return out;
}
