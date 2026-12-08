import { isReduced } from "./motion";

export type MascotState =
  | "idle"
  | "warm"
  | "record"
  | "confirmed"
  | "empty"
  | "active"
  | "collect"
  | "pack"
  | "deliver"
  | "neutral"
  | "inrange"
  | "danger";

export const MASCOT_EYES: Record<MascotState, { l: string; r: string; w: number }> = {
  idle: { l: "M63 163 L96 131 L128 163", r: "M182 163 L215 131 L247 163", w: 14 },
  warm: { l: "M63 163 L96 131 L128 163", r: "M182 163 L215 131 L247 163", w: 14 },
  record: { l: "M95 146 L96 147 L97 146", r: "M214 146 L215 147 L216 146", w: 38 },
  confirmed: { l: "M63 158 L96 126 L128 158", r: "M182 158 L215 126 L247 158", w: 14 },
  empty: { l: "M63 150 L96 150 L128 150", r: "M182 150 L215 150 L247 150", w: 14 },
  active: { l: "M63 141 L96 148 L128 156", r: "M182 156 L215 148 L247 141", w: 14 },
  collect: { l: "M63 150 L96 122 L128 150", r: "M182 150 L215 122 L247 150", w: 14 },
  pack: { l: "M63 138 L96 166 L128 138", r: "M182 138 L215 166 L247 138", w: 14 },
  deliver: { l: "M63 160 L96 134 L128 160", r: "M182 160 L215 134 L247 160", w: 14 },
  neutral: { l: "M63 158 L96 138 L128 158", r: "M182 158 L215 138 L247 158", w: 14 },
  inrange: { l: "M74 152 L96 136 L118 152", r: "M193 152 L215 136 L237 152", w: 13 },
  danger: { l: "M74 146 L96 158 L118 146", r: "M193 146 L215 158 L237 146", w: 13 },
};
export const MASCOT_SMILE: Record<MascotState, string> = {
  idle: "M110 184 Q151 212 193 184",
  warm: "M110 180 Q151 226 193 180",
  record: "M125 190 L177 190",
  confirmed: "M110 184 Q151 212 193 184",
  empty: "M130 186 Q151 196 172 186",
  active: "M125 190 L177 190",
  collect: "M120 186 Q151 208 182 186",
  pack: "M124 190 L178 190",
  deliver: "M112 184 Q151 210 190 184",
  neutral: "M118 188 L184 188",
  inrange: "M118 202 Q151 222 184 202",
  danger: "M124 205 L178 205",
};
export const MASCOT_LID: Partial<Record<MascotState, string>> = {
  collect: "translateY(-9px) rotate(-13deg)",
  pack: "translateY(-4px) rotate(-5deg)",
};
export const MASCOT_LEAN: Partial<Record<MascotState, string>> = { deliver: "rotate(5deg)" };

type Pt = [number, number];

/* ---------- lab-coat mascot (opt-in: solid) ---------- */
export const CM_FACE = {
  from: [256, 340] as Pt,
  to: [256, 168] as Pt,
  k: 1.15,
  w: 26,
  eyes: {
    inrange: [
      [
        [110, 320],
        [165, 258],
        [220, 320],
      ],
      [
        [292, 320],
        [347, 258],
        [402, 320],
      ],
    ] as Pt[][],
    danger: [
      [
        [110, 314],
        [165, 300],
        [220, 270],
      ],
      [
        [292, 270],
        [347, 300],
        [402, 314],
      ],
    ] as Pt[][],
  },
  mouth: {
    inrange: (() => {
      const pts: Pt[] = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12,
          m = 1 - t;
        pts.push([
          m * m * 192 + 2 * m * t * 256 + t * t * 320,
          m * m * 372 + 2 * m * t * 422 + t * t * 372,
        ]);
      }
      return pts;
    })(),
    danger: (() => {
      const pts: Pt[] = [];
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        pts.push([212 + t * 88, 398 + 7 * Math.sin(t * Math.PI * 4)]);
      }
      return pts;
    })(),
  },
};
/** A 512-space face point, moved into the upper part of the panel: unit square out. */
export function cmFaceUV(p: Pt): Pt {
  const F = CM_FACE;
  return [(F.to[0] + (p[0] - F.from[0]) * F.k) / 512, (F.to[1] + (p[1] - F.from[1]) * F.k) / 512];
}
export const CM_COAT = {
  top: 0.56,
  collar: [
    [0.41, 0.56],
    [0.59, 0.56],
    [0.5, 1],
  ] as Pt[],
  lapels: [
    [
      [0.31, 0.56],
      [0.41, 0.56],
      [0.49, 0.9],
      [0.37, 0.72],
    ],
    [
      [0.69, 0.56],
      [0.59, 0.56],
      [0.51, 0.9],
      [0.63, 0.72],
    ],
  ] as Pt[][],
  pocket: [
    [0.7, 0.74],
    [0.88, 0.74],
    [0.88, 0.9],
    [0.7, 0.9],
  ] as Pt[],
  badge: [
    [0.13, 0.66],
    [0.27, 0.66],
    [0.27, 0.74],
    [0.13, 0.74],
  ] as Pt[],
  tip: [
    [0.8, 0.8],
    [0.8, 0.585],
  ] as Pt[],
  green: "#2E5A22",
  white: "#FFFFFF",
  sideWhite: "#EDF1EA",
  orange: "#E8871E",
  cable: "#6F7D6A",
  steel: "#C9D1D8",
};

export interface MascotOptions {
  glasses?: boolean;
  bare?: boolean;
  faceless?: boolean;
  /** body fill, default var(--mascot-fill) */
  fill?: string | null;
  blink?: boolean;
  breathe?: boolean;
  /** role="img" with aria-label (label) instead of decorative */
  informative?: boolean;
  label?: string | null;
  /** the lab-coat mascot (states inrange / danger only) */
  solid?: boolean;
}

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

export function mascotSolidSVG(stateIn: string, opts: MascotOptions = {}): string {
  const state = stateIn === "danger" ? "danger" : "inrange";
  const X = 20,
    Y = 44,
    BW = 260,
    BH = 195,
    C = CM_COAT;
  const ow = +(BW * 0.0107).toFixed(2),
    fw = +((BW * CM_FACE.w) / 512).toFixed(2);
  const P = (u: number, v: number) => (X + u * BW).toFixed(1) + " " + (Y + v * BH).toFixed(1);
  const poly = (pts: Pt[]) => "M" + pts.map((q) => P(q[0], q[1])).join(" L") + " Z";
  const fpath = (pts: Pt[]) =>
    "M" +
    pts
      .map((q) => {
        const uv = cmFaceUV(q);
        return P(uv[0], uv[1]);
      })
      .join(" L");
  const line = ' stroke-linecap="round" stroke-linejoin="round"';
  const ol = ' stroke="' + C.green + '" stroke-width="' + ow + '"' + line;
  const face = (k: "inrange" | "danger") =>
    '<g data-face="' +
    k +
    '" style="opacity:' +
    (k === state ? 1 : 0) +
    ';transition:opacity 250ms ease;">' +
    CM_FACE.eyes[k]
      .map(
        (e) =>
          '<path d="' +
          fpath(e) +
          '" fill="none" stroke-width="' +
          fw +
          '"' +
          line +
          ' style="stroke:var(--mascot-stroke);"></path>',
      )
      .join("") +
    '<path d="' +
    fpath(CM_FACE.mouth[k]) +
    '" fill="none" stroke-width="' +
    fw +
    '"' +
    line +
    ' style="stroke:var(--accent);"></path></g>';
  const cy = Y + C.top * BH,
    r = 14;
  const coatD =
    "M" +
    X +
    " " +
    cy.toFixed(1) +
    " H" +
    (X + BW) +
    " V" +
    (Y + BH - r) +
    " Q" +
    (X + BW) +
    " " +
    (Y + BH) +
    " " +
    (X + BW - r) +
    " " +
    (Y + BH) +
    " H" +
    (X + r) +
    " Q" +
    X +
    " " +
    (Y + BH) +
    " " +
    X +
    " " +
    (Y + BH - r) +
    " Z";
  const informative = !!opts.informative;
  return (
    '<svg data-mascot data-solid data-state="' +
    state +
    '" viewBox="0 0 300 260" xmlns="http://www.w3.org/2000/svg" aria-hidden="' +
    (informative ? "false" : "true") +
    '" role="' +
    (informative ? "img" : "presentation") +
    '"' +
    (informative ? ' aria-label="' + esc(opts.label || "Stock The Block mascot") + '"' : "") +
    ' style="width:100%;height:auto;display:block;overflow:visible;">' +
    '<path d="M' +
    (X + 10) +
    " " +
    (Y - 13) +
    " H" +
    (X + BW - 10) +
    " L" +
    (X + BW) +
    " " +
    Y +
    " H" +
    X +
    ' Z" stroke-width="' +
    ow +
    '"' +
    line +
    ' style="fill:var(--box-side);stroke:var(--mascot-stroke);"></path>' +
    '<rect x="' +
    X +
    '" y="' +
    Y +
    '" width="' +
    BW +
    '" height="' +
    BH +
    '" rx="' +
    r +
    '" stroke-width="' +
    ow +
    '"' +
    line +
    ' style="fill:var(--mascot-fill);stroke:var(--mascot-stroke);"></rect>' +
    '<path d="' +
    coatD +
    '" fill="' +
    C.white +
    '"' +
    ol +
    "></path>" +
    '<path d="' +
    poly(C.collar) +
    '" fill="' +
    C.green +
    '"' +
    ol +
    "></path>" +
    C.lapels
      .map((l) => '<path d="' + poly(l) + '" fill="' + C.white + '"' + ol + "></path>")
      .join("") +
    '<path d="' +
    poly(C.badge) +
    '" fill="' +
    C.orange +
    '"' +
    ol +
    "></path>" +
    '<path d="M' +
    P(0.8, 0.9) +
    " C" +
    P(0.8, 1.02) +
    " " +
    P(0.97, 1.03) +
    " " +
    P(1.035, 0.93) +
    '" fill="none" stroke="' +
    C.cable +
    '" stroke-width="' +
    (ow * 2.6).toFixed(2) +
    '"' +
    line +
    "></path>" +
    '<path d="M' +
    P(C.tip[0][0], C.tip[0][1]) +
    " L" +
    P(C.tip[1][0], C.tip[1][1]) +
    '" fill="none" stroke="' +
    C.green +
    '" stroke-width="' +
    (ow * 4.4).toFixed(2) +
    '"' +
    line +
    "></path>" +
    '<path d="M' +
    P(C.tip[0][0], C.tip[0][1]) +
    " L" +
    P(C.tip[1][0], C.tip[1][1]) +
    '" fill="none" stroke="' +
    C.steel +
    '" stroke-width="' +
    (ow * 2.8).toFixed(2) +
    '"' +
    line +
    "></path>" +
    '<path d="' +
    poly(C.pocket) +
    '" fill="' +
    C.white +
    '"' +
    ol +
    "></path>" +
    '<g data-squash style="transform-origin:150px 90px;">' +
    face("inrange") +
    face("danger") +
    "</g></svg>"
  );
}

function normState(s: string): MascotState {
  return (s in MASCOT_EYES ? s : "idle") as MascotState;
}

/** The mascot's <svg> markup (site.js mascotSVG). */
export function mascotSVG(stateIn: string, opts: MascotOptions = {}): string {
  if (opts.solid) return mascotSolidSVG(stateIn, opts);
  const state = normState(stateIn);
  const e = MASCOT_EYES[state],
    smile = MASCOT_SMILE[state];
  const bare = !!opts.bare,
    faceless = !!opts.faceless,
    glasses = !!opts.glasses && !faceless;
  const fill = opts.fill || "var(--mascot-fill)";
  const lidT = MASCOT_LID[state] || "rotate(0deg)";
  const leanT = MASCOT_LEAN[state] || "rotate(0deg)";
  const breatheAnim = opts.breathe ? "lidBreathe 4s ease-in-out infinite" : "none";
  const blinkLAnim = opts.blink ? "blinkL 6s ease-in-out infinite" : "none";
  const blinkRAnim = opts.blink ? "blinkR 6.4s ease-in-out infinite" : "none";
  const informative = !!opts.informative;
  const label = opts.label || "Stock The Block mascot";
  const isRecord = state === "record",
    isConfirmed = state === "confirmed";
  const bodyMk = bare
    ? ""
    : '<rect x="20" y="20" width="260" height="200" rx="28" fill="' +
      esc(fill) +
      '" style="stroke:var(--mascot-stroke);" stroke-width="12"></rect>' +
      '<g data-lid-g style="transform:' +
      lidT +
      ';transform-origin:150px 93px;transition:transform 340ms cubic-bezier(0.16,1,0.3,1);">' +
      '<path d="M26 93 L274 93" fill="none" stroke-width="12" style="stroke:var(--mascot-stroke); animation:' +
      breatheAnim +
      ';"></path>' +
      "</g>";
  const glassesMk = glasses
    ? '<circle cx="96" cy="152" r="36" fill="none" style="stroke:var(--mascot-stroke);" stroke-width="9"></circle>' +
      '<circle cx="215" cy="152" r="36" fill="none" style="stroke:var(--mascot-stroke);" stroke-width="9"></circle>' +
      '<path d="M132 152 L179 152" fill="none" style="stroke:var(--mascot-stroke);" stroke-width="9"></path>'
    : "";
  const tr =
    "transition:d 260ms cubic-bezier(0.16,1,0.3,1), stroke-width 260ms cubic-bezier(0.16,1,0.3,1);";
  const faceMk = faceless
    ? ""
    : '<path data-eye-l d="' +
      e.l +
      '" fill="none" stroke-width="' +
      e.w +
      '" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--mascot-stroke); transform-box:fill-box; transform-origin:center; animation:' +
      blinkLAnim +
      "; " +
      tr +
      '"></path>' +
      '<path data-eye-r d="' +
      e.r +
      '" fill="none" stroke-width="' +
      e.w +
      '" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--mascot-stroke); transform-box:fill-box; transform-origin:center; animation:' +
      blinkRAnim +
      "; " +
      tr +
      '"></path>' +
      '<path data-mouth-stroke d="' +
      smile +
      '" fill="none" stroke-width="14" stroke-linecap="round" style="stroke:var(--accent); opacity:' +
      (isRecord || isConfirmed ? 0 : 1) +
      '; transition:d 260ms cubic-bezier(0.16,1,0.3,1), opacity 220ms ease;"></path>' +
      '<path data-mouth-o d="M151 170 Q127 170 127 192 Q127 214 151 214 Q175 214 175 192 Q175 170 151 170 Z" style="fill:var(--accent); opacity:' +
      (isRecord ? 1 : 0) +
      '; transition:opacity 220ms ease;"></path>' +
      '<path data-mouth-grin d="M112 176 Q151 224 190 176 Q151 198 112 176 Z" style="fill:var(--accent); opacity:' +
      (isConfirmed ? 1 : 0) +
      '; transition:opacity 220ms ease;"></path>';
  return (
    '<svg data-mascot data-state="' +
    state +
    '" viewBox="0 0 300 260" xmlns="http://www.w3.org/2000/svg" aria-hidden="' +
    (informative ? "false" : "true") +
    '" role="' +
    (informative ? "img" : "presentation") +
    '"' +
    (informative ? ' aria-label="' + esc(label) + '"' : "") +
    ' style="width:100%;height:auto;display:block;">' +
    '<g data-lean-g style="transform:' +
    leanT +
    ';transform-origin:150px 230px;transition:transform 320ms cubic-bezier(0.16,1,0.3,1);">' +
    bodyMk +
    glassesMk +
    faceMk +
    "</g></svg>"
  );
}

/** Repaints an existing mascot <svg> to a new state, with its transitions
    (site.js paintMascot). <Mascot state> calls this for you. */
export function paintMascot(svg: SVGElement | null | undefined, stateIn: string): void {
  if (!svg) return;
  if (svg.hasAttribute("data-solid")) {
    const state = stateIn === "danger" ? "danger" : "inrange";
    if (svg.getAttribute("data-state") === state) return;
    svg.querySelectorAll<SVGGElement>("[data-face]").forEach((g) => {
      g.style.opacity = g.getAttribute("data-face") === state ? "1" : "0";
    });
    const sq = svg.querySelector<SVGGElement>("[data-squash]");
    if (sq && sq.animate && !isReduced()) {
      sq.animate(
        [
          { transform: "scale(1,1)" },
          { transform: "scale(1.04,0.9)" },
          { transform: "scale(1,1)" },
        ],
        { duration: 250, easing: "cubic-bezier(0.16,1,0.3,1)" },
      );
    }
    svg.setAttribute("data-state", state);
    return;
  }
  const state = normState(stateIn);
  const e = MASCOT_EYES[state],
    smile = MASCOT_SMILE[state];
  const isRecord = state === "record",
    isConfirmed = state === "confirmed";
  const q = <T extends Element = SVGElement>(s: string) =>
    svg.querySelector(s) as (T & ElementCSSInlineStyle) | null;
  const eyeL = q("[data-eye-l]"),
    eyeR = q("[data-eye-r]");
  if (eyeL) {
    eyeL.setAttribute("d", e.l);
    eyeL.setAttribute("stroke-width", String(e.w));
  }
  if (eyeR) {
    eyeR.setAttribute("d", e.r);
    eyeR.setAttribute("stroke-width", String(e.w));
  }
  const ms = q("[data-mouth-stroke]");
  if (ms) {
    ms.setAttribute("d", smile);
    ms.style.opacity = isRecord || isConfirmed ? "0" : "1";
  }
  const mo = q("[data-mouth-o]");
  if (mo) mo.style.opacity = isRecord ? "1" : "0";
  const mg = q("[data-mouth-grin]");
  if (mg) mg.style.opacity = isConfirmed ? "1" : "0";
  const lidG = q("[data-lid-g]");
  if (lidG) lidG.style.transform = MASCOT_LID[state] || "rotate(0deg)";
  const leanG = q("[data-lean-g]");
  if (leanG) leanG.style.transform = MASCOT_LEAN[state] || "rotate(0deg)";
  svg.setAttribute("data-state", state);
}

/** The inner markup of a mascot, nested as an <svg> at (x, y), w wide
    (used by the process scenes). */
export function sceneMascot(state: string, x: number, y: number, w: number): string {
  const svg = mascotSVG(state, {});
  const inner = svg.slice(svg.indexOf(">") + 1, svg.lastIndexOf("</svg>"));
  return (
    '<svg x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    ((w * 260) / 300).toFixed(1) +
    '" viewBox="0 0 300 260" overflow="visible">' +
    inner +
    "</svg>"
  );
}
