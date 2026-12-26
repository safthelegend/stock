/* The food drawings, once. The root layout puts them on every page as SVG
   symbols (#food-apple …) and everything draws them with <use>; the 3D box
   draws the same paths on its canvas.

   All six share one scale, one outline and one face, so always size them by
   the same amount per unit. No shading or highlights. */

export type Food = "apple" | "banana" | "milk" | "orange" | "carrot" | "juice";

export const FOOD_INK = "#1F3A17";
export const FOOD_FACE = ["M-20 0L-12.5 -8L-5 0M5 0L12.5 -8L20 0", "M-7 9Q0 16 7 9"];

interface Part {
  d: string;
  /** none for a plain line */
  fill?: string;
  stroke?: string;
  /** outline width; 6 unless said */
  w?: number;
}
export interface FoodArt {
  viewBox: [number, number, number, number];
  parts: Part[];
  /** where the face sits, down from 0 */
  face: number;
}

export const FOOD_ART: Record<Food, FoodArt> = {
  apple: {
    viewBox: [-80, -90, 160, 170],
    parts: [
      {
        d: "M0 -34C-14 -48 -58 -44 -58 2C-58 38 -34 60 0 60C34 60 58 38 58 2C58 -44 14 -48 0 -34Z",
        fill: "#D8483C",
      },
      { d: "M0 -34V-54", w: 7 },
      { d: "M5 -50C11 -70 33 -74 47 -68C41 -50 23 -42 5 -50Z", fill: "#8CC063" },
    ],
    face: 12,
  },
  banana: {
    viewBox: [-85, -72, 170, 135],
    parts: [
      { d: "M-66 -34C-60 72 60 72 66 -34L50 -38C38 10 -38 10 -50 -38Z", fill: "#FFD04A" },
      {
        d: "M50 -38L53 -55L70 -52L66 -34ZM-50 -38L-53 -49L-68 -46L-66 -34Z",
        fill: "#7A5426",
      },
    ],
    face: 19,
  },
  milk: {
    viewBox: [-60, -80, 120, 160],
    parts: [
      {
        d: "M-24 -62H24V-46L38 -18V54Q38 60 32 60H-32Q-38 60 -38 54V-18L-24 -46Z",
        fill: "#FAFBF6",
      },
      { d: "M-24 -46H24L38 -18H-38Z", fill: "#5C86D6" },
    ],
    face: 20,
  },
  orange: {
    viewBox: [-80, -90, 160, 170],
    parts: [
      { d: "M0 -44A52 52 0 1 1 -0.1 -44Z", fill: "#F0973A" },
      { d: "M0 -44V-56", w: 7 },
      { d: "M5 -52C11 -72 33 -76 47 -70C41 -52 23 -44 5 -52Z", fill: "#8CC063" },
      { d: "M-29 -13h.1M27 -20h.1M29 37h.1", w: 5 },
    ],
    face: 14,
  },
  carrot: {
    viewBox: [-60, -95, 120, 170],
    parts: [
      { d: "M-3 -40C-21 -41 -34 -54 -33 -70C-16 -69 -2 -57 -3 -40Z", fill: "#8CC063" },
      { d: "M3 -40C21 -41 34 -54 33 -70C16 -69 2 -57 3 -40Z", fill: "#8CC063" },
      { d: "M0 -39C-13 -50 -12 -66 0 -76C12 -66 13 -50 0 -39Z", fill: "#8CC063" },
      {
        d: "M-36 -35C-20 -47 20 -47 36 -35C43 -1 19 42 0 60C-19 42 -43 -1 -36 -35Z",
        fill: "#F0973A",
      },
      { d: "M-27 18L-16 20M12 30L20 28" },
    ],
    face: -10,
  },
  juice: {
    viewBox: [-60, -80, 120, 160],
    parts: [
      { d: "M10 -28V-48L34 -57", w: 19 },
      { d: "M10 -28V-48L34 -57", w: 7, stroke: "#D8483C" },
      { d: "M-38 -28H38V54Q38 60 32 60H-32Q-38 60 -38 54Z", fill: "#B5D98A" },
      { d: "M-38 -28H38V-10H-38Z", fill: "#F0973A" },
    ],
    face: 22,
  },
};

const symbol = (name: string, { viewBox, parts, face }: FoodArt) =>
  `<symbol id="food-${name}" viewBox="${viewBox.join(" ")}">` +
  `<g stroke="${FOOD_INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">` +
  parts
    .map(
      (p) =>
        `<path fill="${p.fill || "none"}"` +
        (p.w ? ` stroke-width="${p.w}"` : "") +
        (p.stroke ? ` stroke="${p.stroke}"` : "") +
        ` d="${p.d}"/>`,
    )
    .join("") +
  `</g><use href="#food-face" y="${face}"/></symbol>`;

/** What the root layout's hidden <svg> holds. */
export const FOOD_SYMBOLS =
  `<defs><g id="food-face" fill="none" stroke="${FOOD_INK}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round">` +
  FOOD_FACE.map((d) => `<path d="${d}"/>`).join("") +
  "</g></defs>" +
  Object.entries(FOOD_ART)
    .map(([name, art]) => symbol(name, art))
    .join("");

/** A plain food (no white border) for an SVG string: its 0,0 at x,y, `k` times
    its drawn size, tilted by r degrees. */
export function foodUse(food: Food, x: number, y: number, k: number, r = 0): string {
  const [vx, vy, w, h] = FOOD_ART[food].viewBox;
  return (
    `<use href="#food-${food}" x="${vx}" y="${vy}" width="${w}" height="${h}" ` +
    `transform="translate(${x} ${y}) rotate(${r}) scale(${k})"/>`
  );
}
