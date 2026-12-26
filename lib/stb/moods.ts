import { box } from "./box";

/* The mascot's moods: a face, and sometimes something over the box. Only on
   the unlinked /preview page until they're picked. */

const K = "#22391a",
  O = "#e8871e",
  R = "#d8483c",
  W = 17;
const ln = (d: string, w = W, c = K, f = "none") =>
  `<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x: number, y: number, r = 11) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${K}"/>`;
const drop = (x: number, y: number, s = 1) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -20 C10 -5 15 2 15 10 A15 15 0 0 1 -15 10 C-15 2 -10 -5 0 -20Z" fill="#8fc7ea" stroke="${K}" stroke-width="6" stroke-linejoin="round"/>`;
const ht = `M209 438 L244 409 L281 438`,
  hr = `M328 438 L363 409 L400 438`;
export const MOODS: Record<string, { face: string; over?: string; note: string }> = {
  Happy: {
    note: "The everyday face",
    face: ln(ht) + ln(hr) + ln("M263 462 Q305 485 347 462", W, O),
  },
  Worried: {
    note: "Food help cut, something’s off",
    face:
      ln("M207 412 L256 389", 13) +
      ln("M402 412 L353 389", 13) +
      dot(243, 432) +
      dot(366, 432) +
      ln("M272 482 Q305 455 338 482", W, O),
    over: drop(421, 372, 1.05),
  },
  "Too warm": {
    note: "Above 41°F",
    face:
      `<ellipse cx="205" cy="465" rx="25" ry="14" fill="${R}" opacity=".55"/><ellipse cx="404" cy="465" rx="25" ry="14" fill="${R}" opacity=".55"/>` +
      ln("M216 406 L256 424 L216 442", 15) +
      ln("M393 406 L353 424 L393 442", 15) +
      `<path d="M273 458 H337 Q335 498 305 498 Q275 498 273 458Z" fill="${K}" stroke="${K}" stroke-width="9" stroke-linejoin="round"/><path d="M288 486 Q305 470 322 486 Q316 495 305 495 Q294 495 288 486Z" fill="${R}"/>`,
    over:
      drop(425, 362, 1.05) +
      drop(182, 385, 0.8) +
      ["218", "300", "382"]
        .map((x, i) => ln(`M${x} ${i == 1 ? 208 : 214} q-15 -17 0 -33 q15 -17 0 -33`, 11, R))
        .join(""),
  },
  Asleep: {
    note: "No deliveries yet, or loading",
    face:
      ln("M209 420 Q245 447 281 420") +
      ln("M328 420 Q364 447 400 420") +
      `<ellipse cx="305" cy="476" rx="13" ry="11" fill="${O}" stroke="${K}" stroke-width="6"/>`,
    over:
      ln("M392 224 h34 l-34 38 h34", 12) +
      ln("M446 164 h26 l-26 30 h26", 10) +
      ln("M488 122 h18 l-18 21 h18", 8),
  },
  Lost: {
    note: "Page not found",
    face:
      ln("M206 398 Q243 378 279 396", 12) +
      dot(243, 428, 12) +
      ln("M330 412 L396 412", 12) +
      dot(364, 434, 12) +
      ln("M262 478 q11 -13 22 0 t22 0 t22 0 t22 0", 14, O),
    over:
      ln("M276 160 Q276 124 308 124 Q341 124 341 154 Q341 176 309 184 V200", 17, K) +
      dot(309, 229, 11),
  },
  Celebrating: {
    note: "Milestones, like 4,000 lbs",
    face:
      ln("M205 432 L244 400 L285 432", 18) +
      ln("M324 432 L363 400 L404 432", 18) +
      `<path d="M252 452 H358 Q352 502 305 502 Q258 502 252 452Z" fill="${O}" stroke="${K}" stroke-width="9" stroke-linejoin="round"/><path d="M262 456 H348 L345 467 H265Z" fill="#fff"/>`,
    over:
      `<g transform="rotate(-9 262 236)"><path d="M212 246 L262 118 L312 246 Q262 266 212 246Z" fill="#ffd04a" stroke="${K}" stroke-width="7" stroke-linejoin="round"/><path d="M231 201 Q262 214 294 201 M246 160 Q262 168 279 160" fill="none" stroke="#2f6fa8" stroke-width="11"/><circle cx="262" cy="114" r="16" fill="${R}" stroke="${K}" stroke-width="7"/></g>` +
      [
        [118, 180, 20, R],
        [92, 262, -30, "#2f6fa8"],
        [150, 118, 50, "#4e8a35"],
        [380, 130, -20, "#2f6fa8"],
        [446, 176, 35, "#ffd04a"],
        [498, 236, -15, R],
        [470, 108, 70, "#4e8a35"],
        [520, 150, 10, O],
      ]
        .map(
          ([x, y, r, c]) =>
            `<rect x="-6" y="-13" width="12" height="26" rx="3" transform="translate(${x} ${y}) rotate(${r})" fill="${c}"/>`,
        )
        .join("") +
      ln("M70 210 q12 -14 24 0 t24 0", 8, "#4e8a35").replace("M70", "M62") +
      ln("M484 300 q12 -14 24 0 t24 0", 8, R),
  },
};

/** The box wearing a mood, as an <svg> string. */
export function moodBox(name: string): string {
  const m = MOODS[name];
  const s = box({ id: "mood" + name.replace(/\W/g, ""), tone: "green" });
  const face = s.indexOf('<g class="bx-face">');
  return s.slice(0, face) + '<g class="bx-face">' + m.face + "</g></g>" + (m.over || "") + "</svg>";
}
