import type { CSSProperties, ReactNode } from "react";

/* The logo's friends: school-lunch food drawn like the logo, as die-cut
   stickers. `falling` adds the three motion lines above it. Styles: .sticker
   in styles/source/cardboard.css. */

export type Food = "apple" | "orange" | "milk" | "banana" | "carrot" | "juice";

const INK = "var(--sticker-ink, #3b592a)",
  CREAM = "#ecf3e1",
  SMILE = "#db8d3c";

const eyes = (x: number, y: number, s = 1) => (
  <path
    d={`M${x - 20 * s} ${y + 4 * s} l${8 * s} ${-8 * s} l${8 * s} ${8 * s} M${x + 4 * s} ${y + 4 * s} l${8 * s} ${-8 * s} l${8 * s} ${8 * s}`}
    fill="none"
    stroke={INK}
    strokeWidth={5 * s}
    strokeLinecap="round"
    strokeLinejoin="round"
  />
);
const smile = (x: number, y: number, s = 1, color = SMILE) => (
  <path
    d={`M${x - 9 * s} ${y} q${9 * s} ${8 * s} ${18 * s} 0`}
    fill="none"
    stroke={color}
    strokeWidth={4.5 * s}
    strokeLinecap="round"
  />
);
const leaf = "M53 21 Q60 4 84 10 Q79 28 53 21Z";
const round = "M50 20 a35 35 0 1 0 0.01 0Z";
const banana =
  "M16 27 C15 67 47 94 88 80 C94 77 93 69 87 68 C64 72 43 55 37 25 C36 18 17 17 16 27Z";
const carrot = "M50 97 C35 80 25 52 30 41 C36 31 64 31 70 41 C75 52 65 80 50 97Z";
const carrotTop =
  "M50 37 C40 28 35 17 38 9 C45 12 48 18 50 24 C51 14 55 7 61 4 C66 15 60 29 50 37Z";
const carton = "M23 42 L34 25 V12 H66 V25 L77 42 V93 H23Z";
const box = "M26 29 H74 V94 H26Z";

/** `cut` is the outline the sticker is cut along; `art` is drawn on top. */
const FOODS: Record<Food, { cut: string; art: ReactNode }> = {
  apple: {
    cut: round + leaf,
    art: (
      <>
        <path d={round} fill="#c94438" />
        <path d={leaf} fill="#86b255" />
        {eyes(50, 53)}
        {smile(50, 65)}
      </>
    ),
  },
  orange: {
    cut: round + leaf,
    art: (
      <>
        <path d={round} fill="#e0913d" />
        <path d={leaf} fill="#86b255" />
        {eyes(50, 53)}
        {smile(50, 65, 1, INK)}
      </>
    ),
  },
  milk: {
    cut: carton,
    art: (
      <>
        <path d={carton} fill={CREAM} />
        <path d="M23 49 H77 V60 H23Z" fill="#8aa9e0" stroke="none" />
        <path d="M34 25 H66 M23 42 H77 M23 49 V60 M77 49 V60" fill="none" />
        {eyes(50, 72, 0.72)}
        {smile(50, 80, 0.8)}
      </>
    ),
  },
  banana: {
    cut: banana,
    art: (
      <>
        <path d={banana} fill="#f2c550" />
        <path d="M16 27 C22 32 31 31 37 25" fill="none" />
        <g transform="rotate(38 44 67)">
          {eyes(44, 64, 0.62)}
          {smile(44, 71, 0.62)}
        </g>
      </>
    ),
  },
  carrot: {
    cut: carrot + carrotTop,
    art: (
      <>
        <path d={carrotTop} fill="#86b255" />
        <path d={carrot} fill="#e8871e" />
        {eyes(50, 52, 0.72)}
        {smile(50, 61, 0.75, INK)}
      </>
    ),
  },
  juice: {
    cut: box + "M52 29 V13 H66",
    art: (
      <>
        <path d="M52 29 V13 H66" fill="none" stroke={INK} strokeWidth={9} />
        <path d="M52 29 V13 H66" fill="none" stroke="#c94438" strokeWidth={3} />
        <path d={box} fill="#a9cf86" />
        <path d="M26 41 H74" fill="none" />
        {eyes(50, 62, 0.8)}
        {smile(50, 73, 0.85)}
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
  falling?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const { cut, art } = FOODS[food];
  return (
    <svg
      className={"sticker" + (className ? " " + className : "")}
      viewBox="0 0 100 100"
      aria-hidden="true"
      style={style}
    >
      {falling && (
        <path
          d="M30 -34 L35 -6 M49 -42 L51 -8 M68 -32 L67 -6"
          fill="none"
          stroke="#fff"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      )}
      <path className="sticker-cut" d={cut} strokeWidth="15" strokeLinejoin="round" />
      <g stroke={INK} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
        {art}
      </g>
    </svg>
  );
}
