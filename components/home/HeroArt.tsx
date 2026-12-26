import FoodSticker, { type Food } from "@/components/site/FoodSticker";
import type { CSSProperties } from "react";
import HeroScale from "./HeroScale";

/* The hero's picture: six foods around the box on its scale. x and y are each
   sticker's centre, in % of the picture's width. They stay clear of the scale
   and of each other at every size, since everything scales together. */
const FOODS: { food: Food; x: number; y: number; r: number; falling?: boolean }[] = [
  { food: "apple", x: 11, y: 14, r: -7, falling: true },
  { food: "carrot", x: 33, y: 12.5, r: 9 },
  { food: "banana", x: 59, y: 11.5, r: -4 },
  { food: "orange", x: 88, y: 14, r: 6, falling: true },
  { food: "milk", x: 17, y: 39.5, r: -6 },
  { food: "juice", x: 83, y: 40, r: 7 },
];

export default function HeroArt() {
  return (
    <div className="hero-art">
      {FOODS.map((s, i) => (
        <span
          key={s.food}
          className="hero-drop"
          style={
            {
              left: s.x + "cqw",
              top: s.y + "cqw",
              "--r": s.r + "deg",
              "--i": (i * 5) % FOODS.length,
            } as CSSProperties
          }
        >
          <FoodSticker food={s.food} falling={s.falling} />
        </span>
      ))}
      <HeroScale />
    </div>
  );
}
