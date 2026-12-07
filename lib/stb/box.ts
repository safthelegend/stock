/* ============================================================================
   The cardboard mascot (port of assets/box.js).
   ----------------------------------------------------------------------------
   The front page's 3D mascot seen head-on, in kraft cardboard. The outline is
   projected from that renderer's own camera and box, so the two can't drift.

   Pure markup generators (SSR-safe):
     box(opts)        -> the box's <svg> markup (class "bx")
     boxFace(opts)    -> the small avatar <svg> (class "bx-mini")
   Imperative helpers (client only; take the <svg class="bx"> or any element
   containing one, e.g. a <CardboardBox> ref):
     boxFlaps(el, open)   opens/shuts the lid (animated, overshoots on open)
     boxBurst(el, ms?)    opens the lid for a moment, then shuts it
     boxHop(el)           one small hop
     boxSetFace(el, face) happy | wow | lost
     sceneLid(el, key)    plays a polished scene's lid in step with its 6 s
                          loop; returns a stop function
   The polished process scenes (box.js polishScene) are built directly by
   processScene(key, { polished: true }) in lib/stb/scenes.ts.

   Motion stops under reduced motion / lite: the lid jumps straight there.
   Styles: styles/cardboard.css (sheet "cardboard").
   ========================================================================= */
import { isReduced } from "./motion";

type Pt = [number, number];
type P3 = [number, number, number];

const HW = 0.8, HH = 0.6, HD = 0.6, D = 1.2, LT = 0.08;
const CAM_Y = 0.85, CAM_Z = 5.1, GROUP_Y = -0.45, SIZE = 600;
const pitch = Math.atan2(CAM_Y, CAM_Z), cp = Math.cos(pitch), sp = Math.sin(pitch);
const focal = (SIZE / 2) / Math.tan(35 * Math.PI / 360);
function project(p: P3): Pt {
  const y = p[1] + GROUP_Y - CAM_Y, z = p[2] - CAM_Z;
  const yv = y * cp - z * sp, d = -(y * sp + z * cp);
  return [SIZE / 2 + focal * p[0] / d, SIZE / 2 - focal * yv / d];
}
function lidPoint(p: P3, a: number): P3 {
  const ca = Math.cos(a), sa = Math.sin(a);
  return [p[0], HH + (p[1] * ca + p[2] * sa), -HD + (-p[1] * sa + p[2] * ca)];
}
const f1 = (n: number) => Math.round(n * 10) / 10;
const poly = (q: Pt[]) => "M" + q.map((p) => f1(p[0]) + " " + f1(p[1])).join(" L") + " Z";
function area(q: Pt[]) {
  let s = 0;
  for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; s += a[0] * b[1] - b[0] * a[1]; }
  return s;
}

const FRONT = ([[-HW, -HH, HD], [HW, -HH, HD], [HW, HH, HD], [-HW, HH, HD]] as P3[]).map(project);
const RIM = ([[-HW, HH, -HD], [HW, HH, -HD], [HW, HH, HD], [-HW, HH, HD]] as P3[]).map(project);
const FACING = area(FRONT) > 0;
const LID: Record<string, P3[]> = {
  front: [[-HW, 0, D], [HW, 0, D], [HW, LT, D], [-HW, LT, D]],
  top: [[-HW, LT, 0], [-HW, LT, D], [HW, LT, D], [HW, LT, 0]],
  under: [[-HW, 0, D], [-HW, 0, 0], [HW, 0, 0], [HW, 0, D]],
  tapeTop: [[-0.12, LT, 0], [-0.12, LT, D], [0.12, LT, D], [0.12, LT, 0]],
  tapeFront: [[-0.12, 0, D], [0.12, 0, D], [0.12, LT, D], [-0.12, LT, D]],
};
const OPEN = 40 * Math.PI / 180;
function lidPaths(a: number) {
  const q: Record<string, Pt[]> = {};
  for (const k in LID) q[k] = LID[k].map((p) => project(lidPoint(p, a)));
  const topShows = (area(q.top) > 0) === FACING;
  return {
    top: topShows ? poly(q.top) : "", tapeTop: topShows ? poly(q.tapeTop) : "",
    under: topShows ? "" : poly(q.under),
    front: poly(q.front), tapeFront: poly(q.tapeFront),
  };
}

const TL = FRONT[3], TR = FRONT[2], BL = FRONT[0];
function at(u: number, v: number): Pt {
  u /= 512; v /= 512;
  return [TL[0] + u * (TR[0] - TL[0]) + v * (BL[0] - TL[0]), TL[1] + u * (TR[1] - TL[1]) + v * (BL[1] - TL[1])];
}
const line = (list: Pt[]) => "M" + list.map((p) => { const s = at(p[0], p[1]); return f1(s[0]) + " " + f1(s[1]); }).join(" L");
function curve(a: Pt, c: Pt, b: Pt) {
  const A = at(a[0], a[1]), C = at(c[0], c[1]), B = at(b[0], b[1]);
  return "M" + f1(A[0]) + " " + f1(A[1]) + " Q" + f1(C[0]) + " " + f1(C[1]) + " " + f1(B[0]) + " " + f1(B[1]);
}
const wobble: Pt[] = [];
for (let wi = 0; wi <= 16; wi++) wobble.push([212 + wi / 16 * 88, 398 + 7 * Math.sin(wi / 16 * Math.PI * 4)]);
const O = at(256, 392);

export type BoxFaceName = "happy" | "wow" | "lost";
export const FACES: Record<BoxFaceName, { eyes: [string, string]; mouth: string }> = {
  happy: {
    eyes: [line([[110, 320], [165, 258], [220, 320]]), line([[292, 320], [347, 258], [402, 320]])],
    mouth: '<path class="bx-smile" d="' + curve([192, 372], [256, 422], [320, 372]) + '"/>',
  },
  wow: {
    eyes: [line([[110, 312], [165, 250], [220, 312]]), line([[292, 312], [347, 250], [402, 312]])],
    mouth: '<ellipse class="bx-o" cx="' + f1(O[0]) + '" cy="' + f1(O[1]) + '" rx="20" ry="24"/>',
  },
  lost: {
    eyes: [line([[110, 314], [165, 300], [220, 270]]), line([[292, 270], [347, 300], [402, 314]])],
    mouth: '<path class="bx-smile" d="' + line(wobble) + '"/>',
  },
};

const BASE = ([[-HW, -HH, -HD], [HW, -HH, -HD], [HW, -HH, HD], [-HW, -HH, HD]] as P3[]).map(project);
const bx0 = Math.min(...BASE.map((p) => p[0])), bx1 = Math.max(...BASE.map((p) => p[0]));
const by0 = Math.min(...BASE.map((p) => p[1])), by1 = Math.max(...BASE.map((p) => p[1]));
const GROUND = { cx: f1((bx0 + bx1) / 2), cy: f1(by1 - (by1 - by0) * 0.15), rx: f1((bx1 - bx0) * 0.62), ry: f1((by1 - by0) * 0.42) };
const FOOT = [f1((bx0 + bx1) / 2), f1(by1)];

const VB = "50 70 500 500";

export type BoxAccessory = "tophat" | "bowtie" | "flag" | "hardhat" | "beanie" | "glasses";
export type BoxItem = "apple" | "milk" | "banana";

const ACC: Record<BoxAccessory, string> = {
  tophat:
    '<g class="bx-acc bx-acc-tophat">' +
      '<ellipse class="bx-ink-fill" cx="300" cy="262" rx="88" ry="13"/>' +
      '<path class="bx-ink-fill" d="M250 262 L256 144 Q256 134 266 134 H334 Q344 134 344 144 L350 262 Z"/>' +
      '<path class="bx-band" d="M253 212 H347 L348.5 238 H251.5 Z"/>' +
      '<path class="bx-shine" d="M270 150 V198"/>' +
    "</g>",
  hardhat:
    '<g class="bx-acc bx-acc-hardhat">' +
      '<path class="bx-hat-y" d="M216 262 Q216 172 300 172 Q384 172 384 262 Z"/>' +
      '<path class="bx-line" d="M300 174 V260 M268 182 Q258 216 258 260 M332 182 Q342 216 342 260"/>' +
      '<path class="bx-hat-y" d="M188 260 H412 Q420 280 400 280 H200 Q180 280 188 260 Z"/>' +
    "</g>",
  beanie:
    '<g class="bx-acc bx-acc-beanie">' +
      '<path class="bx-green" d="M222 258 Q222 172 300 172 Q378 172 378 258 Z"/>' +
      '<rect class="bx-green-2" x="212" y="238" width="176" height="34" rx="12"/>' +
      '<path class="bx-rib" d="M230 245 V265 M248 245 V265 M266 245 V265 M284 245 V265 M302 245 V265 M320 245 V265 M338 245 V265 M356 245 V265 M372 245 V265"/>' +
      '<circle class="bx-band" cx="300" cy="164" r="19"/>' +
    "</g>",
  glasses:
    '<g class="bx-acc bx-acc-glasses">' +
      '<circle class="bx-lens" cx="244" cy="414" r="48"/><circle class="bx-lens" cx="364" cy="414" r="48"/>' +
      '<path class="bx-line" d="M292 410 Q304 396 316 410 M196 406 L140 390 M412 406 L462 390"/>' +
    "</g>",
  bowtie:
    '<g class="bx-acc bx-acc-bowtie">' +
      '<path class="bx-band" d="M300 502 L264 486 Q256 502 264 518 Z"/>' +
      '<path class="bx-band" d="M300 502 L336 486 Q344 502 336 518 Z"/>' +
      '<rect class="bx-band-2" x="289" y="491" width="22" height="22" rx="6"/>' +
    "</g>",
  flag:
    '<g class="bx-acc bx-acc-flag">' +
      '<path class="bx-arm" d="M466 430 Q494 424 506 396"/>' +
      '<path class="bx-pole" d="M510 522 V150"/>' +
      '<path class="bx-pennant" d="M514 154 L544 170 L514 186 Z" style="fill:var(--bx-flag, #2E5A22)"/>' +
      '<circle class="bx-band" cx="510" cy="146" r="7"/>' +
    "</g>",
};
const ITEMS: Record<BoxItem, string> = {
  apple:
    '<g class="bx-item" style="--d:0ms">' +
      '<path class="bx-stem" d="M232 184 Q234 168 240 160"/>' +
      '<path class="bx-leaf" d="M238 170 Q256 152 272 164 Q256 180 238 170 Z"/>' +
      '<path class="bx-apple" d="M232 184 C208 166 182 186 186 214 C190 242 214 254 232 244 C250 254 274 242 278 214 C282 186 256 166 232 184 Z"/>' +
      '<path class="bx-shine" d="M206 202 Q200 214 204 226"/>' +
    "</g>",
  milk:
    '<g class="bx-item" style="--d:110ms">' +
      '<path class="bx-milk" d="M274 166 L288 146 H312 L326 166 V266 H274 Z"/>' +
      '<path class="bx-line" d="M274 166 H326 M288 146 L300 166 L312 146"/>' +
      '<rect class="bx-milk-band" x="274" y="196" width="52" height="22"/>' +
    "</g>",
  banana:
    '<g class="bx-item" style="--d:220ms">' +
      '<path class="bx-banana" d="M340 252 C380 244 404 210 400 166 Q412 162 416 170 C424 218 392 264 344 266 Q330 260 340 252 Z"/>' +
      '<path class="bx-stem" d="M400 166 L398 154"/>' +
    "</g>",
};
const POP_LINES = '<g class="bx-pops"><path d="M176 172 Q164 188 168 206"/><path d="M188 146 L178 136"/>' +
  '<path d="M430 162 Q444 178 440 198"/><path d="M414 140 L424 130"/></g>';

/** "a b, c" or ["a","b"] -> ["a","b"] */
export function list(v: string | readonly string[] | null | undefined): string[] {
  return Array.isArray(v) ? [...v] : String(v || "").split(/[\s,]+/).filter(Boolean);
}
const esc = (s: string) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const a11y = (label?: string | null) =>
  label ? ' role="img" aria-label="' + esc(label) + '"' : ' aria-hidden="true" focusable="false"';
function lidMarkup(a: number) {
  const L = lidPaths(a);
  return '<g class="bx-lid">' +
    '<path class="bx-under" d="' + L.under + '"/>' +
    '<path class="bx-top" d="' + L.top + '"/><path class="bx-tape" d="' + L.tapeTop + '"/>' +
    '<path class="bx-lid-edge" d="' + L.front + '"/><path class="bx-tape" d="' + L.tapeFront + '"/></g>';
}
const toneCls = (t?: string | null) => (t === "green" ? " bx-tone-green" : "");

/* Ids must match between server and client render, so they come from the
   caller (React useId) when there is one; a counter otherwise. */
let uid = 0;
const cleanId = (s: string) => s.replace(/[^A-Za-z0-9_-]/g, "");
function hash(s: string) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }

export interface BoxOptions {
  /** accessories, worn in a fixed order */
  acc?: BoxAccessory[] | string | null;
  /** lid open (and any items show) */
  open?: boolean;
  /** food in the box */
  items?: BoxItem[] | string | null;
  face?: BoxFaceName | string | null;
  /** gives it role="img" + aria-label; without one it is decorative */
  label?: string | null;
  /** pennant colour */
  flag?: string | null;
  /** "green": the logo's green instead of kraft */
  tone?: "green" | string | null;
  /** extra classes on the <svg> (box.js cls / data-box-class) */
  cls?: string | null;
  /** id seed for gradients (pass React useId() for hydration-stable output) */
  id?: string;
  /** extra attributes / inline style on the <svg> (used by polished scenes) */
  attrs?: string;
  style?: string;
}

/** The box's <svg> markup (box.js STB.box). */
export function box(opts: BoxOptions = {}): string {
  const id = opts.id ? "bx" + cleanId(opts.id) : "bx" + (++uid);
  const acc = list(opts.acc as string | string[]), items = list(opts.items as string | string[]);
  const face = FACES[(opts.face as BoxFaceName) || "happy"] || FACES.happy;
  // A stable "random" blink offset, so server and client agree.
  const blink = (-(hash(id) % 500) / 100).toFixed(2) + "s";
  const has = (k: string) => acc.indexOf(k) > -1;
  const style = "--bx-foot:" + FOOT[0] + "px " + FOOT[1] + "px;" + (opts.flag ? "--bx-flag:" + esc(opts.flag) + ";" : "") + (opts.style || "");
  return '<svg class="bx' + toneCls(opts.tone) + (opts.cls ? " " + opts.cls : "") + '" viewBox="' + VB + '" xmlns="http://www.w3.org/2000/svg"' +
    a11y(opts.label) + (opts.attrs ? " " + opts.attrs : "") + ' data-open="' + (opts.open ? "true" : "false") + '" style="' + style + '">' +
    "<defs>" +
      '<radialGradient id="' + id + 'g"><stop offset="0" class="bx-g0"/><stop offset="0.55" class="bx-g0"/><stop offset="1" class="bx-g1"/></radialGradient>' +
      '<linearGradient id="' + id + 'f" x1="0" y1="0" x2="0" y2="1"><stop offset="0.5" class="bx-shade-0"/><stop offset="1" class="bx-shade-1"/></linearGradient>' +
    "</defs>" +
    '<ellipse class="bx-ground" cx="' + GROUND.cx + '" cy="' + GROUND.cy + '" rx="' + GROUND.rx + '" ry="' + GROUND.ry + '" fill="url(#' + id + 'g)"/>' +
    '<g class="bx-body">' +
      (has("flag") ? ACC.flag : "") +
      '<path class="bx-hole" d="' + poly(RIM) + '"/>' +
      lidMarkup(opts.open ? OPEN : 0) +
      (items.length ? '<g class="bx-items">' + items.map((k) => ITEMS[k as BoxItem] || "").join("") + POP_LINES + "</g>" : "") +
      '<path class="bx-front" d="' + poly(FRONT) + '"/>' +
      '<path class="bx-shade" d="' + poly(FRONT) + '" fill="url(#' + id + 'f)"/>' +
      '<g class="bx-face">' +
        '<g class="bx-eyes" style="animation-delay:' + blink + '"><path d="' + face.eyes[0] + '"/><path d="' + face.eyes[1] + '"/></g>' +
        face.mouth +
      "</g>" +
      (["glasses", "bowtie", "tophat", "hardhat", "beanie"] as BoxAccessory[]).filter(has).map((k) => ACC[k]).join("") +
    "</g></svg>";
}

const MINI = (() => {
  const L = lidPaths(0), x0 = FRONT[3][0] - 2, s = 44 / (FRONT[2][0] - FRONT[3][0] + 4);
  const top = project(lidPoint([0, LT, 0], 0))[1], y0 = top - (48 / s - (FRONT[0][1] - top)) / 2;
  return '<g transform="scale(' + s.toFixed(5) + ") translate(" + f1(-x0 + 2 / s) + " " + f1(-y0) + ')">' +
    '<path class="bxm-lid" d="' + L.top + '"/><path class="bxm-lid bxm-lid-shade" d="' + L.top + '"/>' +
    '<path class="bxm-body" d="' + L.front + '"/>' +
    '<path class="bxm-body" d="' + poly(FRONT) + '"/>' +
    '<g class="bxm-eyes"><path d="' + FACES.happy.eyes[0] + '"/><path d="' + FACES.happy.eyes[1] + '"/></g>' +
    '<path class="bxm-smile" d="' + curve([192, 372], [256, 422], [320, 372]) + '"/></g>';
})();

export interface BoxFaceOptions {
  tone?: "green" | string | null;
  /** cardboard colour */
  tint?: string | null;
  /** outline and eyes colour (the logo's green is #3B592A) */
  ink?: string | null;
  label?: string | null;
  cls?: string | null;
}
/** The small box for avatars, bullets and icons (box.js STB.boxFace). */
export function boxFace(opts: BoxFaceOptions = {}): string {
  const css = (opts.tint ? "--bx-tint:" + esc(opts.tint) + ";" : "") + (opts.ink ? "--bx-ink:" + esc(opts.ink) + ";" : "");
  const tint = css ? ' style="' + css + '"' : "";
  return '<svg class="bx-mini' + toneCls(opts.tone) + (opts.cls ? " " + opts.cls : "") + '" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"' +
    a11y(opts.label) + tint + ">" + MINI + "</svg>";
}

/* ---------------- imperative helpers (client only) ---------------- */

/** The <svg class="bx"> itself, or the first one inside el. */
export function svgOf(el: Element | null | undefined): SVGSVGElement | null {
  if (!el) return null;
  return el.tagName.toLowerCase() === "svg" && el.classList.contains("bx")
    ? (el as SVGSVGElement)
    : el.querySelector<SVGSVGElement>("svg.bx");
}

const lidState = new WeakMap<SVGSVGElement, { a: number; raf: number }>();
function setLid(s: SVGSVGElement, a: number) {
  const L = lidPaths(a), g = s.querySelector(".bx-lid");
  if (!g) return;
  const p = g.children;
  p[0].setAttribute("d", L.under); p[1].setAttribute("d", L.top); p[2].setAttribute("d", L.tapeTop);
  p[3].setAttribute("d", L.front); p[4].setAttribute("d", L.tapeFront);
}
function swingLid(s: SVGSVGElement, open: boolean) {
  const st = lidState.get(s) || { a: s.getAttribute("data-open") === "true" ? OPEN : 0, raf: 0 };
  const from = st.a, to = open ? OPEN : 0, t0 = performance.now(), ms = open ? 560 : 380;
  cancelAnimationFrame(st.raf);
  lidState.set(s, st);
  if (isReduced() || from === to) { st.a = to; setLid(s, to); return; }
  const ease = (t: number) => (open ? 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2) : t * t * (3 - 2 * t));
  const step = (now: number) => {
    const t = Math.min(1, (now - t0) / ms);
    st.a = from + (to - from) * ease(t);
    setLid(s, st.a);
    if (t < 1) st.raf = requestAnimationFrame(step); else st.a = to;
  };
  step(t0);
}

/** Opens or shuts the lid. */
export function boxFlaps(el: Element | null | undefined, open: boolean): void {
  const s = svgOf(el);
  if (!s) return;
  s.setAttribute("data-open", open ? "true" : "false");
  swingLid(s, !!open);
}

/** Stops any running lid animation / burst timer on this box (call on unmount). */
export function boxStop(el: Element | null | undefined): void {
  const s = svgOf(el);
  if (!s) return;
  const st = lidState.get(s);
  if (st) cancelAnimationFrame(st.raf);
  const t = bursts.get(s);
  if (t) clearTimeout(t);
}

const bursts = new WeakMap<SVGSVGElement, ReturnType<typeof setTimeout>>();
/** Opens the lid for a moment (default 2400 ms), then shuts it. */
export function boxBurst(el: Element | null | undefined, ms?: number): void {
  const s = svgOf(el);
  if (!s || isReduced()) return;
  const prev = bursts.get(s);
  if (prev) clearTimeout(prev);
  boxFlaps(s, true);
  bursts.set(s, setTimeout(() => boxFlaps(s, false), ms || 2400));
}

/** One small hop (restarts the CSS animation). */
export function boxHop(el: Element | null | undefined): void {
  const s = svgOf(el);
  if (!s || isReduced()) return;
  s.classList.remove("is-hop");
  void s.getBoundingClientRect();
  s.classList.add("is-hop");
}

/** Swaps the face (happy, wow or lost); the eyes keep their blink timing. */
export function boxSetFace(el: Element | null | undefined, name: BoxFaceName | string): void {
  const s = svgOf(el), face = FACES[name as BoxFaceName];
  if (!s || !face) return;
  const g = s.querySelector(".bx-face"), eyes = g && g.querySelector(".bx-eyes");
  if (!g || !eyes) return;
  eyes.children[0].setAttribute("d", face.eyes[0]);
  eyes.children[1].setAttribute("d", face.eyes[1]);
  Array.from(g.children).forEach((n) => { if (n !== eyes) g.removeChild(n); });
  g.insertAdjacentHTML("beforeend", face.mouth);
  s.setAttribute("data-face", name);
}

/* ---------- the process scenes, polished (used by lib/stb/scenes.ts) ---------- */
export const FRIDGE = '<svg class="sc-fridge" x="172" y="46" width="58" height="89.6" viewBox="0 0 110 170" overflow="visible">' +
  '<path d="M14 34 V168 M96 34 V168" fill="none" stroke="#2B170A" stroke-width="5"/> <path d="M3 36 L55 12 L107 36 Z" fill="#CB9152" stroke="#2B170A" stroke-width="4"/> <rect x="25" y="46" width="60" height="122" rx="8" fill="#EAF2DE" stroke="#2B170A" stroke-width="4"/> <path d="M25 90 H85" fill="none" stroke="#2B170A" stroke-width="3.5"/> <path d="M75 58 V78 M75 102 V128" fill="none" stroke="#2B170A" stroke-width="5"/> <path d="M49 148 C40 141 35 137 35 131 C35 126 39 123 43 123 C45.5 123 47.6 124.4 49 126.6 C50.4 124.4 52.5 123 55 123 C59 123 63 126 63 131 C63 137 58 141 49 148 Z" fill="#E8871E" stroke="#2B170A" stroke-width="3"/></svg>';

/** Where the polished box goes in place of a flat scene mascot at (x, y, w). */
export function sceneBoxPlacement(x: number, y: number, w: number) {
  const x0 = x + w * 20 / 300, x1 = x + w * 280 / 300, foot = y + w * 220 / 300;
  const S = (x1 - x0) / 0.6688, bx = x0 - 0.1656 * S, by = foot - 0.9144 * S;
  const k = S / 500;
  return {
    bx, by, S,
    /** the front panel's opening, for masking food that drops in */
    food: { x0: bx + (132.8 - 50) * k, x1: bx + (467.2 - 50) * k, y0: by + (289.7 - 70) * k },
  };
}

/* [open at, shut at] in ms of the scene's 6 s loop. */
export const SCENE_LID: Record<string, [number, number]> = { collect: [500, 3600], pack: [650, 2650], post: [2500, 4300] };

/** Plays a polished scene's lid in step with its loop. Returns a stop function. */
export function sceneLid(el: Element | null | undefined, key: string): () => void {
  const b = el ? el.querySelector<SVGSVGElement>(".sc-bx") : null;
  const t = SCENE_LID[key];
  let ids: ReturnType<typeof setTimeout>[] = [];
  if (b) boxFlaps(b, false);
  if (!b || !t || isReduced()) return () => {};
  const loop = () => {
    ids = [setTimeout(() => boxFlaps(b, true), t[0]), setTimeout(() => boxFlaps(b, false), t[1]), setTimeout(loop, 6000)];
  };
  loop();
  return () => { ids.forEach(clearTimeout); boxStop(b); boxFlaps(b, false); };
}
