import { lineBadge } from "@/lib/transit/lines";
import { Fragment } from "react";

function Badge({ id }: { id: string }) {
  return <span {...lineBadge(id)}>{id}</span>;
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
