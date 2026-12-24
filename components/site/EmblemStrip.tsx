"use client";

import { EMBLEMS, logoVar, type Emblem } from "@/lib/data/emblems";
import { useHydrated } from "@/lib/hooks/useHydrated";
import { useMotion } from "@/lib/stb/useMotion";
import { useEffect, useRef, useState, type CSSProperties } from "react";

/* The school emblem carousel (site.js initEmblems), <div class="emblem-track"
   data-emblems>. Static wrapped row on the server and under reduced motion;
   otherwise a rail of the row + an aria-hidden copy scrolling at ~40px/s. */

function Row({
  items,
  copy,
  rowRef,
}: {
  items: Emblem[];
  copy?: boolean;
  rowRef?: React.Ref<HTMLUListElement>;
}) {
  return (
    <ul
      ref={rowRef}
      className="emblem-row"
      aria-label={copy ? undefined : "Schools our team comes from"}
      aria-hidden={copy ? "true" : undefined}
    >
      {items.map((s) => (
        <li
          key={s.full}
          className={"emblem has-logo" + (s.wide ? " wide" : "")}
          style={{ "--logo": logoVar(s) } as CSSProperties}
        >
          <span className="emblem-mark" aria-hidden="true" />
          <span className="emblem-name" title={s.full}>
            {s.name}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function EmblemStrip({
  className = "emblem-track",
  emblems = EMBLEMS,
}: {
  className?: string;
  emblems?: Emblem[];
}) {
  const items = emblems.filter((s) => s.logo && !s.offStrip);
  const hydrated = useHydrated();
  const { reduced } = useMotion();
  const moving = hydrated && !reduced;
  const [dur, setDur] = useState<string | undefined>();
  const row = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!moving) return;
    const pace = () => {
      if (row.current) setDur(Math.max(20, row.current.scrollWidth / 40) + "s");
    };
    pace();
    addEventListener("resize", pace, { passive: true });
    return () => removeEventListener("resize", pace);
  }, [moving]);

  return (
    <div
      className={className + (moving ? " is-moving" : "")}
      data-emblems=""
      style={dur ? ({ "--dur": dur } as CSSProperties) : undefined}
    >
      {moving ? (
        <div className="emblem-rail">
          <Row items={items} rowRef={row} />
          <Row items={items} copy />
        </div>
      ) : (
        <Row items={items} />
      )}
    </div>
  );
}
