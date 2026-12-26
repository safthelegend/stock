import FoodSticker, { type Food } from "@/components/site/FoodSticker";
import HeroBox from "./HeroBox";
import HeroScale from "./HeroScale";
import type { CSSProperties } from "react";

/* The hero's picture: school lunch raining down around the 3D box, which sits
   on a scale that reads the live total (HeroScale).
   x and y are each sticker's centre and w its width, in % of the picture. */
const RAIN: { food: Food; x: number; y: number; w: number; r: number }[] = [
  { food: "orange", x: 10, y: 24, w: 14, r: -5 },
  { food: "apple", x: 30, y: 13, w: 10, r: 4 },
  { food: "banana", x: 50, y: 9, w: 11, r: -8 },
  { food: "carrot", x: 69, y: 13, w: 10, r: 8 },
  { food: "apple", x: 90, y: 22, w: 15, r: 7 },
  { food: "milk", x: 13, y: 61, w: 14, r: -8 },
  { food: "juice", x: 88, y: 62, w: 13, r: 10 },
  { food: "carrot", x: 3, y: 92, w: 10, r: -12 },
  { food: "orange", x: 98, y: 95, w: 11, r: 8 },
];

export default function HeroArt() {
  return (
    <div className="hero-art">
      <div className="hero-rain">
        <HeroBox />
        {RAIN.map((s, i) => (
          <span
            key={i}
            className="hero-drop"
            style={
              {
                left: s.x + "%",
                top: s.y + "%",
                width: s.w + "%",
                "--r": s.r + "deg",
                "--i": (i * 5) % RAIN.length,
              } as CSSProperties
            }
          >
            <FoodSticker food={s.food} falling />
          </span>
        ))}
      </div>
      <HeroScale />
    </div>
  );
}
