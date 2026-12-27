"use client";

import { schoolColor } from "@/lib/data/schoolColors";
import { today, type PortalContext } from "@/lib/portal/deliveries";
import { clock, spotsLeft, type Haul } from "@/lib/portal/schools";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { useEffect, useState } from "react";

/* On top of every tab on the day of your haul, or when you're a backup and a
   spot opens up. */
export default function HaulToday({
  context,
  onOpen,
}: {
  context: PortalContext;
  onOpen: (school: string) => void;
}) {
  const { db, user, verified } = context;
  const [hauls, setHauls] = useState<Haul[]>([]);
  useEffect(() => {
    if (!verified) return;
    return onSnapshot(
      query(collection(db, "hauls"), where("date", "==", today())),
      (snap) => setHauls(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as Haul)),
      () => {}, // the Schools tab says so if the database refuses
    );
  }, [db, verified]);

  const mine = hauls
    .filter((h) => user.uid in h.people || (user.uid in h.backups && spotsLeft(h) > 0))
    .sort((a, b) => a.time.localeCompare(b.time));
  return mine.map((h) => {
    const going = user.uid in h.people;
    const others = Object.entries(h.people)
      .filter(([id]) => id !== user.uid)
      .map(([, n]) => n);
    const c = schoolColor(h.school);
    return (
      <aside key={h.id} className="haul-now" style={{ background: c.bg, color: c.ink }}>
        <img src={"/assets/schools/stocky/" + h.school + ".png"} width={96} height={96} alt="" />
        <div>
          <h2>{going ? "You have a haul today" : "You’re backup, and a spot opened today"}</h2>
          <p>
            {clock(h.time) + " to " + h.place}
            {others.length ? ", with " + others.join(" and ") : ""}
          </p>
        </div>
        <button type="button" onClick={() => onOpen(h.school)}>
          {going ? "See the haul" : "Take the spot"}
        </button>
      </aside>
    );
  });
}
