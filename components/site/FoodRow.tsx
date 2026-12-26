import FoodSticker, { type Food } from "./FoodSticker";

/** A few food stickers standing at the end of a heading's row. */
export default function FoodRow({ list }: { list: Food[] }) {
  return (
    <span className="food-row" aria-hidden="true">
      {list.map((f) => (
        <FoodSticker key={f} food={f} />
      ))}
    </span>
  );
}
