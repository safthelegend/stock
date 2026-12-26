import { useId, type CSSProperties, type ReactNode } from "react";

/* School-lunch food as die-cut stickers: flat, seen straight on, lit from the
   top left (one flat shadow on the right, one small highlight on the left).

   They're all drawn to one scale, so the outline, the white border and the
   face come out the same on every one. Set the size with --u, the length of
   one drawing unit; never give a sticker a width. Styles: .sticker in
   styles/source/cardboard.css. */

export type Food = "apple" | "orange" | "milk" | "banana" | "carrot" | "juice";

const INK = "#22391a",
  LINE = 6,
  BORDER = 8;

/** The one face, drawn around 0,0. Dark green: the orange smile is the box's. */
const Face = ({ x, y, r = 0, s = 1 }: { x: number; y: number; r?: number; s?: number }) => (
  <path
    d="M-20 2 L-12 -6 L-4 2 M4 2 L12 -6 L20 2 M-8 9 Q0 17 8 9"
    transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}
    fill="none"
    stroke={INK}
    strokeWidth="5"
  />
);
const Shine = ({ d, color }: { d: string; color: string }) => (
  <path d={d} fill="none" stroke={color} strokeWidth="7" />
);

interface Drawing {
  /** x y width height, with room for the white border */
  box: [number, number, number, number];
  /** the front of the food: filled, outlined, and what the shadow is cut to */
  body: string;
  fill: string;
  /** drawn on the body, inside its outline */
  inside: ReactNode;
  /** leaves and such, outlined and part of the sticker's edge */
  extra?: { d: string; fill: string }[];
  /** a line with its own ink edge (stem, straw) */
  stick?: { d: string; width: number; color?: string };
  /** creases, highlight and face, on top of everything */
  top: ReactNode;
}

const FOODS: Record<Food, Drawing> = {
  apple: {
    box: [-1, -13, 129, 146],
    body: "M61 32 C46 17 14 20 11 56 C8 90 34 121 51 121 C57 121 58 117 62 117 C66 117 68 121 75 121 C96 120 118 88 115 54 C112 19 76 17 61 32Z",
    fill: "#c85243",
    inside: <path d="M90 8 C111 42 104 92 70 130 H130 V8Z" fill="#a33c30" />,
    extra: [{ d: "M66 21 C71 5 90 -5 110 1 C106 19 87 30 66 21Z", fill: "#8bb463" }],
    stick: { d: "M61 34 C60 24 61 16 65 9", width: 0 },
    top: (
      <>
        <Shine d="M24 58 C24 47 29 39 36 35" color="#e79b8f" />
        <Face x={60} y={73} />
      </>
    ),
  },
  orange: {
    box: [-5, -7, 136, 145],
    body: "M60 22 A52 52 0 1 1 59.9 22Z",
    fill: "#e39b49",
    inside: (
      <>
        <path d="M100 26 C106 78 72 112 18 106 V135 H125 V26Z" fill="#c97e33" />
        <path d="M72 41 h.1 M83 49 h.1 M35 100 h.1" stroke="#c97e33" strokeWidth="6" fill="none" />
      </>
    ),
    extra: [{ d: "M71 22 C79 5 100 2 117 11 C109 29 88 34 71 22Z", fill: "#8bb463" }],
    stick: { d: "M58 25 L70 22", width: 0 },
    top: (
      <>
        <Shine d="M24 65 C25 55 32 46 42 42" color="#f4cb95" />
        <Face x={59} y={76} />
      </>
    ),
  },
  banana: {
    box: [0, -1, 162, 137],
    body: "M13 18 L32 12 L48 33 C65 61 101 84 139 94 C151 98 151 113 140 116 C84 131 22 104 13 18Z",
    fill: "#f9d362",
    inside: (
      <>
        <path d="M10 26 C30 94 88 116 146 101 V135 H0 V26Z" fill="#dcaa45" />
        <path d="M8 12 L30 6 L52 30 L18 45Z" fill="#a7b65d" />
        <path d="M135 86 C130 98 131 110 135 124 H160 V86Z" fill="#6b4b27" />
      </>
    ),
    top: (
      <>
        <path d="M19 44 L47 32" fill="none" stroke={INK} strokeWidth={LINE} />
        <Shine d="M40 53 L49 68" color="#fdebae" />
        <Face x={82} y={88} r={29} s={0.86} />
      </>
    ),
  },
  carrot: {
    box: [-2, -12, 98, 168],
    body: "M14 46 C28 34 66 34 80 46 C87 78 64 124 47 142 C30 124 7 78 14 46Z",
    fill: "#e49245",
    inside: <path d="M71 28 C76 72 62 112 38 148 H100 V28Z" fill="#c17331" />,
    extra: [
      { d: "M44 41 C25 39 13 24 15 7 C33 10 46 24 44 41Z", fill: "#8bb463" },
      { d: "M50 41 C69 39 81 24 79 7 C61 10 48 24 50 41Z", fill: "#8bb463" },
      { d: "M47 41 C34 29 35 12 47 1 C59 12 60 29 47 41Z", fill: "#8bb463" },
    ],
    top: (
      <>
        <path
          d="M20 98 L30 100 M56 104 L64 102 M32 118 L40 119"
          fill="none"
          stroke={INK}
          strokeWidth="4.5"
        />
        <Shine d="M25 51 C30 48 35 47 41 47" color="#f3bf8c" />
        <Face x={46} y={74} />
      </>
    ),
  },
  milk: {
    box: [-2, -2, 106, 150],
    body: "M28 10 H74 V34 L92 63 V136 H10 V63 L28 34Z",
    fill: "#f8faf4",
    inside: (
      <>
        <path d="M6 63 H96 V84 H6Z" fill="#6786d2" />
        <path d="M62 6 V34 L79 63 V140 H100 V6Z" fill="#cfd8e2" />
        <path d="M79 63 H96 V84 H79Z" fill="#4b69b3" />
      </>
    ),
    top: (
      <>
        <path d="M28 34 H74 M10 63 H92" fill="none" stroke={INK} strokeWidth={LINE} />
        <Shine d="M20 74 H31" color="#a9bdf0" />
        <Face x={45} y={106} />
      </>
    ),
  },
  juice: {
    box: [-1, -10, 97, 149],
    body: "M12 38 H76 V127 H12Z",
    fill: "#b0d17f",
    inside: (
      <>
        <path d="M6 109 H80 V130 H6Z" fill="#e39b49" />
        <path d="M65 34 H80 V109 H65Z" fill="#8fb565" />
        <path d="M65 109 H80 V130 H65Z" fill="#c97e33" />
      </>
    ),
    stick: { d: "M54 38 V18 L77 6", width: 7, color: "#c85243" },
    top: (
      <>
        <path d="M12 52 H76" fill="none" stroke={INK} strokeWidth={LINE} />
        <Shine d="M21 61 V65" color="#dcecc0" />
        <Face x={39} y={83} s={0.96} />
      </>
    ),
  },
};

export default function FoodSticker({
  food,
  falling,
  className,
  style,
}: {
  food: Food;
  /** three white motion lines above it */
  falling?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const clip = "f" + useId().replace(/[^A-Za-z0-9]/g, "");
  const { box, body, fill, inside, extra = [], stick, top } = FOODS[food];
  const cut = LINE + BORDER * 2;
  const mid = box[0] + box[2] / 2 - (food === "apple" || food === "orange" ? 8 : 0);
  return (
    <svg
      className={"sticker" + (className ? " " + className : "")}
      viewBox={box.join(" ")}
      aria-hidden="true"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ "--fw": box[2], ...style } as CSSProperties}
    >
      <clipPath id={clip}>
        <path d={body} />
      </clipPath>
      {falling && (
        <path
          d={`M${mid - 22} ${box[1] - 28} l5 22 M${mid} ${box[1] - 34} v26 M${mid + 22} ${box[1] - 28} l-5 22`}
          fill="none"
          stroke="#fff"
          strokeWidth={LINE}
        />
      )}
      <g className="sticker-cut">
        <path d={body + extra.map((e) => e.d).join("")} strokeWidth={cut} />
        {stick && (
          <path d={stick.d} strokeWidth={stick.width + (stick.width ? 2 : 1) * LINE + BORDER * 2} />
        )}
      </g>
      {extra.map((e) => (
        <path key={e.d} d={e.d} fill={e.fill} stroke={INK} strokeWidth={LINE} />
      ))}
      {stick && (
        <>
          <path
            d={stick.d}
            fill="none"
            stroke={INK}
            strokeWidth={stick.width + (stick.width ? 2 : 1) * LINE}
          />
          {stick.color && (
            <path d={stick.d} fill="none" stroke={stick.color} strokeWidth={stick.width} />
          )}
        </>
      )}
      <path d={body} fill={fill} />
      <g clipPath={`url(#${clip})`}>{inside}</g>
      <path d={body} fill="none" stroke={INK} strokeWidth={LINE} />
      {top}
    </svg>
  );
}
