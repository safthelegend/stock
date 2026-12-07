/* ============================================================================
   The process scenes (home page's Our Process, tracking page).
   Port of site.js SCENES/processScene and box.js polishScene.

   processScene(key)                        -> the flat scene <svg> markup
   processScene(key, { polished: true, id }) -> the same scene with the
       cardboard box (green) in place of the flat mascot, the community
       fridge in place of the food bank, and a shirt on the student, exactly
       as box.js polishScene() rewrote it. Style it inside a .postcard.
   Styled and animated by styles/scenes.css (sheet "scenes"; the polished
   version also needs "cardboard"). In React: <ProcessScene name polished />.
   ============================================================================ */
import { sceneMascot } from "./mascot";
import { box, FRIDGE, sceneBoxPlacement } from "./box";

export type SceneKey = "collect" | "pack" | "walk" | "post";
export const SCENE_KEYS: SceneKey[] = ["collect", "pack", "walk", "post"];

/* Each scene in parts, so the polished version can be assembled from the
   same pieces. `mascot` is [state, x, y, w]; `food` is drawn behind the flat
   box but over the polished one (masked where it passes the front). */
interface Parts {
  before: string;
  food: string;
  mascot: [string, number, number, number];
  after: string;
}
const PARTS: Record<Exclude<SceneKey, "walk">, Parts> = {
  collect: {
    before:
      '<rect class="sc-table" x="14" y="128" width="212" height="7" rx="3"/>' +
      '<path class="sc-leg" d="M32 135 V148 M208 135 V148"/>',
    food:
      '<g class="sc-apple"><path class="stem" d="M36 108 V102"/><path class="leaf" d="M37 104 Q42 96 49 99 Q45 106 37 104 Z"/><circle cx="36" cy="118" r="10"/></g>' +
      '<g class="sc-banana"><path class="fruit" d="M188 112 Q200 130 222 118 Q219 115 217 112 Q203 120 194 108 Z"/><path class="tip" d="M188 112 L185 108"/></g>',
    mascot: ["collect", 65, 47, 110],
    after:
      '<rect class="sc-tape" x="109" y="77" width="22" height="8" rx="2"/>' +
      '<path class="sc-spark" d="M176 48 L179 56 L187 59 L179 62 L176 70 L173 62 L165 59 L173 56 Z"/>',
  },
  pack: {
    before:
      '<g class="sc-thermo"><rect class="tube" x="20" y="42" width="14" height="76" rx="7"/><rect class="mercury" x="24" y="56" width="6" height="62" rx="3"/><circle class="bulb" cx="27" cy="122" r="10"/></g>' +
      '<rect class="sc-table" x="58" y="128" width="124" height="7" rx="3"/>' +
      '<rect class="sc-scale" x="98" y="135" width="44" height="13" rx="3"/><text class="sc-readout" x="120" y="144.5">12 lb</text>',
    food: '<g class="sc-ice"><rect x="193" y="110" width="30" height="20" rx="5"/><path d="M208 113 V127 M202 116.5 L214 123.5 M202 123.5 L214 116.5"/></g>',
    mascot: ["pack", 65, 47, 110],
    after:
      '<g class="sc-flakes"><path d="M60 40 V52 M54 43 L66 49 M54 49 L66 43"/><path d="M186 58 V68 M181 60.5 L191 65.5 M181 65.5 L191 60.5"/><path d="M150 22 V32 M145 24.5 L155 29.5 M145 29.5 L155 24.5"/></g>',
  },
  post: {
    before:
      '<path class="sc-ground" d="M6 136 H92"/>' +
      '<g class="sc-screen"><rect class="win" x="98" y="20" width="128" height="94" rx="8"/><path class="bar" d="M98 36 H226"/>' +
        '<circle class="dot" cx="108" cy="28" r="2.6"/><circle class="dot" cx="116" cy="28" r="2.6"/><circle class="dot" cx="124" cy="28" r="2.6"/>' +
        '<g class="sc-rows"><rect x="106" y="62" width="112" height="11" rx="3"/><rect x="106" y="79" width="112" height="11" rx="3"/><rect x="106" y="96" width="112" height="11" rx="3"/></g>' +
        '<g class="sc-row-new"><rect class="hi" x="106" y="43" width="112" height="13" rx="3"/><path d="M111 49.5 L114 52.5 L119 46.5"/><rect class="ln" x="124" y="47.5" width="56" height="4.5" rx="2"/><rect class="ln" x="190" y="47.5" width="22" height="4.5" rx="2"/></g>' +
        '<path class="base" d="M88 116 H236 L228 124 H96 Z"/>' +
      "</g>" +
      '<text class="sc-plus" x="214" y="16">+1</text>' +
      '<circle class="sc-packet" cx="58" cy="70" r="4.5"/>',
    food: "",
    mascot: ["confirmed", 4, 69, 80],
    after: "",
  },
};
const WALK_BANK =
  '<path class="roof" d="M170 80 L201 56 L232 80 Z"/><rect class="wall" x="175" y="80" width="52" height="56"/><rect class="door" x="194" y="106" width="14" height="30" rx="2"/><path class="heart" d="M201 97 C197 93 192 95 192 89.5 C192 86.5 195 85 197.5 86.5 C199 87.5 200 88.5 201 90 C202 88.5 203 87.5 204.5 86.5 C207 85 210 86.5 210 89.5 C210 95 205 93 201 97 Z"/>';
const WALK_BODY = '<path class="limb" d="M40 94 L40 112"/>';
const WALK_SHIRT = '<path class="sc-shirt" d="M33.5 113 L34.3 98.5 Q35 93.6 40 93.6 Q45 93.6 45.7 98.5 L46.5 113 Z"/>';

function walk(polished: boolean, id: string): string {
  return '<path class="sc-ground" d="M6 136 H234"/>' +
    '<g class="sc-bank">' + (polished ? FRIDGE : WALK_BANK) + "</g>" +
    '<g class="sc-walker">' +
      '<path class="limb leg leg-a" d="M40 112 L40 134"/><path class="limb leg leg-b" d="M40 112 L40 134"/>' +
      (polished ? WALK_SHIRT : WALK_BODY) + '<circle class="head" cx="40" cy="85" r="7.5"/>' +
      (polished ? polishedBox(44, 78, 42, id) : sceneMascot("deliver", 44, 78, 42)) +
      '<path class="limb" d="M40 98 L50 104"/>' +
    "</g>" +
    '<g class="sc-check"><circle cx="201" cy="42" r="10"/><path d="M196 42 L199.5 45.5 L206 38.5"/></g>';
}

function polishedBox(x: number, y: number, w: number, id: string): string {
  const { bx, by, S } = sceneBoxPlacement(x, y, w);
  return box({
    tone: "green", cls: "sc-bx", id,
    attrs: 'x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + S.toFixed(1) + '" height="' + S.toFixed(1) + '"',
    style: " width: " + S.toFixed(1) + "px; height: " + S.toFixed(1) + "px;",
  });
}

export interface SceneOptions {
  /** the cardboard box, fridge and shirt (box.js polishScene) */
  polished?: boolean;
  /** id seed for the mask/gradient ids; pass React useId() */
  id?: string;
}

/** The scene's inner markup (no outer <svg>). */
export function sceneInner(key: SceneKey, opts: SceneOptions = {}): string {
  const id = (opts.id || "sc" + key).replace(/[^A-Za-z0-9_-]/g, "");
  if (key === "walk") return walk(!!opts.polished, id);
  const p = PARTS[key];
  const [st, x, y, w] = p.mascot;
  if (!opts.polished) return p.before + p.food + '<g class="sc-box">' + sceneMascot(st, x, y, w) + "</g>" + p.after;
  let food = "";
  if (p.food) {
    const { food: fz } = sceneBoxPlacement(x, y, w), mid = "scFood" + id;
    food = '<mask id="' + mid + '" maskUnits="userSpaceOnUse" x="-40" y="-60" width="320" height="260">' +
      '<rect x="-40" y="-60" width="320" height="260" fill="#fff"/>' +
      '<rect x="' + (fz.x0 - 1).toFixed(1) + '" y="' + fz.y0.toFixed(1) + '" width="' + (fz.x1 - fz.x0 + 2).toFixed(1) + '" height="120" fill="#000"/></mask>' +
      '<g mask="url(#' + mid + ')">' + p.food + "</g>";
  }
  return p.before + '<g class="sc-box">' + polishedBox(x, y, w, id) + "</g>" + food + p.after;
}

/** processScene("collect" | "pack" | "walk" | "post") -> the scene's <svg>. */
export function processScene(key: SceneKey, opts: SceneOptions = {}): string {
  return '<svg class="scene sc-' + key + '" viewBox="0 0 240 150" xmlns="http://www.w3.org/2000/svg">' + sceneInner(key, opts) + "</svg>";
}
