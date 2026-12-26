import FoodSticker, { type Food } from "@/components/site/FoodSticker";
import type { CSSProperties } from "react";
import HeroScale from "./HeroScale";

/* The hero's picture: six foods around the box on its scale. x and y are each
   sticker's centre, in % of the picture's width. They stay clear of the scale
   and of each other at every size, since everything scales together. */
const FOODS: { food: Food; x: number; y: number; r: number; falling?: boolean }[] = [
  { food: "apple", x: 13, y: 13.5, r: -7, falling: true },
  { food: "banana", x: 40, y: 11, r: -4 },
  { food: "juice", x: 62.5, y: 9.5, r: 7 },
  { food: "orange", x: 87, y: 13.5, r: 6, falling: true },
  { food: "milk", x: 13, y: 41, r: -6 },
  { food: "carrot", x: 87.5, y: 41, r: 9 },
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
