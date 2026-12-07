"use client";
/* Interactive checks for the style guide: repaint a mascot, drive a box. */
import { useRef, useState } from "react";
import Mascot from "@/components/site/Mascot";
import CardboardBox, { type CardboardBoxHandle } from "@/components/site/CardboardBox";
import type { MascotState } from "@/lib/stb/mascot";
import type { BoxFaceName } from "@/lib/stb/box";

const CYCLE: MascotState[] = ["idle", "collect", "pack", "deliver", "record", "confirmed", "empty", "active"];
const FACES: BoxFaceName[] = ["happy", "wow", "lost"];

export default function StyleGuideDemo() {
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const [face, setFace] = useState(0);
  const box = useRef<CardboardBoxHandle>(null);
  return (
    <div className="sg-row" style={{ marginTop: 28 }}>
      <div className="sg-cell"><Mascot state={CYCLE[i]} className="sg-mascot" />{CYCLE[i]}</div>
      <div className="sg-cell"><CardboardBox ref={box} className="sg-box" tone="green" items="apple milk banana" open={open} face={FACES[face]} />box</div>
      <div className="sg-btns">
        <button type="button" onClick={() => setI((i + 1) % CYCLE.length)}>Next mascot state</button>
        <button type="button" onClick={() => setOpen(!open)}>{open ? "Shut" : "Open"} lid</button>
        <button type="button" onClick={() => box.current?.burst()}>Burst</button>
        <button type="button" onClick={() => box.current?.hop()}>Hop</button>
        <button type="button" onClick={() => setFace((face + 1) % FACES.length)}>Face: {FACES[face]}</button>
      </div>
    </div>
  );
}
