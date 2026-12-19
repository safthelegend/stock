import { Fragment } from "react";

/* Subway and bus lines, drawn the way New Yorkers know them: a yellow circle
   for the Q. Colours are the ones in the MTA's own timetable data.

   The MTA owns its line symbols and asks apps that show them to get a licence,
   which is free for free apps:
   https://www.mta.info/doing-business-with-us/licensing-program
   Set CIRCLES to false to show plain labels instead. */
const CIRCLES = true;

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

function Badge({ id }: { id: string }) {
  const subway = COLOR.get(id);
  if (!CIRCLES) return <span className="ln is-plain">{id}</span>;
  return (
    <span className={"ln " + (subway ? "is-subway" : "is-bus")} style={subway}>
      {id}
    </span>
  );
}

/** One or more lines that will all do; read out as "Q or B". */
export default function Lines({ ids, word = "or" }: { ids: string[]; word?: "or" | "and" }) {
  return (
    <span className="lns">
      {ids.map((id, i) => (
        <Fragment key={id}>
          {i > 0 && <span className="vh">{" " + word + " "}</span>}
          <Badge id={id} />
        </Fragment>
      ))}
    </span>
  );
}
