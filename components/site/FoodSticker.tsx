import { FOOD_ART, type Food } from "@/lib/stb/foods";
import type { CSSProperties } from "react";

export type { Food };

/** the white border, all the way round */
const BORDER = 8;

/* A food as a die-cut sticker. The drawing is the shared symbol; the border
   is the same paths behind it, in white. Set the size with --u, the length of
   one drawing unit, never a width, so every sticker's outline matches.
   Styles: .sticker in styles/source/cardboard.css. */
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
  const { viewBox, parts } = FOOD_ART[food];
  const [x, y, width, height] = viewBox;
  return (
    <svg
      className={"sticker" + (className ? " " + className : "")}
      viewBox={viewBox.join(" ")}
      aria-hidden="true"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ "--fw": width, ...style } as CSSProperties}
    >
      {falling && (
        <path
          d={`M-22 ${y - 20} l5 22 M0 ${y - 26} v26 M22 ${y - 20} l-5 22`}
          fill="none"
          stroke="#fff"
          strokeWidth="6"
        />
      )}
      {parts.map((p) => (
        <path
          key={p.d + p.w}
          d={p.d}
          fill={p.fill ? "#fff" : "none"}
          stroke="#fff"
          strokeWidth={(p.w || 6) + BORDER * 2}
        />
      ))}
      <use href={"#food-" + food} x={x} y={y} width={width} height={height} />
    </svg>
  );
}
