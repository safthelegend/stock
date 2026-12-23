/* Subway line colours, as given in the MTA's own timetable data. */
const COLORS: [string, string, string?][] = [
  ["1 2 3", "#d82233"],
  ["4 5 6", "#009952"],
  ["7", "#9a38a1"],
  ["A C E", "#0062cf"],
  ["B D F M", "#eb6800"],
  ["G", "#799534"],
  ["J Z", "#8e5c33"],
  ["L S", "#7c858c"],
  ["N Q R W", "#f6bc26", "#000"],
];
const COLOR = new Map(
  COLORS.flatMap(([ids, background, color = "#fff"]) =>
    ids.split(" ").map((id) => [id, { background, color }] as const),
  ),
);

const BUS_COLOR = "#0062cf";

/* Lines are drawn the way New Yorkers know them: a yellow circle for the Q.

   The MTA owns its line symbols and asks apps that show them to get a licence,
   which is free for free apps:
   https://www.mta.info/doing-business-with-us/licensing-program
   Set CIRCLES to false to show plain labels instead. */
const CIRCLES = true;

/** How a line's badge looks, in the list and on the map. */
export function lineBadge(id: string): {
  className: string;
  style?: { background: string; color: string };
} {
  if (!CIRCLES) return { className: "ln is-plain" };
  const subway = COLOR.get(id);
  return { className: "ln " + (subway ? "is-subway" : "is-bus"), style: subway };
}
/** A line's colour as a route on the map. */
export function routeColor(id: string): string {
  return COLOR.get(id)?.background || BUS_COLOR;
}
