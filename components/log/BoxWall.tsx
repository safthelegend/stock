"use client";

import FoodRow from "@/components/site/FoodRow";
import { WallBox, WallBoxDefs } from "@/components/site/WallBox";
import { useMemo } from "react";
import { lbs, shortDay, type LogRow } from "./logData";

/* The box wall: one mascot for every verified delivery, stacked from the
   ground up in the order they were made, coloured by school. */

const COLORS: [tint: string, ink: string][] = [
  ["#c8e2a8", "#22391a"],
  ["#ffd04a", "#3f3208"],
  ["#a9c8f2", "#1c3558"],
  ["#f4a99e", "#5a1f17"],
  ["#f3e2bd", "#4a3416"],
  ["#cdb8ec", "#38245c"],
  ["#9fdccb", "#123f34"],
  ["#f5c08a", "#54300b"],
];

export default function BoxWall({ rows }: { rows: LogRow[] | null }) {
  const { boxes, schools } = useMemo(() => {
    const boxes = (rows || [])
      .filter((r) => r.status === "accepted")
      .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
    const count = new Map<string, number>();
    boxes.forEach((r) => {
      const s = r.school || "Partner school";
      count.set(s, (count.get(s) || 0) + 1);
    });
    const schools = [...count].sort((a, b) => b[1] - a[1]);
    return { boxes, schools };
  }, [rows]);
  if (!boxes.length) return null;
  const colorOf = (school?: string) =>
    COLORS[
      Math.max(
        0,
        schools.findIndex(([s]) => s === (school || "Partner school")),
      ) % COLORS.length
    ];

  return (
    <section className="wall" aria-labelledby="wallHd">
      <header className="food-head">
        <h2 id="wallHd">The box wall</h2>
        <p>One box for every verified delivery, stacked from the first one up.</p>
        <FoodRow list={["apple", "milk", "orange"]} />
      </header>
      <WallBoxDefs />
      <div
        className="wall-boxes"
        role="img"
        aria-label={
          boxes.length +
          " boxes, one for each verified delivery: " +
          schools.map(([s, n]) => s + " " + n).join(", ")
        }
      >
        {boxes.map((r) => {
          const [tint, ink] = colorOf(r.school);
          return (
            <WallBox
              key={r.id}
              tint={tint}
              ink={ink}
              title={`${r.school || "Partner school"}, ${shortDay(r.date)}, ${lbs(r.weightLbs)}`}
            />
          );
        })}
      </div>
      <ul className="wall-key">
        {schools.map(([s, n]) => (
          <li key={s}>
            <i style={{ background: colorOf(s)[0] }} aria-hidden="true" />
            {s} <b>{n}</b>
          </li>
        ))}
      </ul>
    </section>
  );
}
