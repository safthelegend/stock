"use client";

import { mascotSVG, paintMascot, type MascotState } from "@/lib/stb/mascot";
import { useEffect, useRef, useState, type CSSProperties } from "react";

/* The flat mascot (site.js .mascot-slot / mascotSVG / paintMascot).
   <Mascot state="collect" blink />  ->  <span class="mascot-slot"><svg data-mascot ...></span>
   Changing `state` repaints the existing <svg> with the same transitions as
   the original (eyes, mouth, lid, lean). Other props are read once. */

export interface MascotProps {
  state?: MascotState;
  glasses?: boolean;
  bare?: boolean;
  faceless?: boolean;
  fill?: string;
  blink?: boolean;
  breathe?: boolean;
  /** role="img" + aria-label (label) */
  informative?: boolean;
  label?: string;
  /** the lab-coat mascot (states inrange / danger) */
  solid?: boolean;
  /** extra classes; "mascot-slot" is always there */
  className?: string;
  as?: "span" | "div";
  style?: CSSProperties;
  id?: string;
}

export default function Mascot({
  state = "idle",
  as: Tag = "span",
  className,
  style,
  id,
  ...opts
}: MascotProps) {
  const ref = useRef<HTMLElement>(null);
  const [html] = useState(() => mascotSVG(state, opts));
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    paintMascot(ref.current?.querySelector<SVGSVGElement>("svg[data-mascot]"), state);
  }, [state]);
  return (
    <Tag
      ref={ref as never}
      id={id}
      style={style}
      className={"mascot-slot" + (className ? " " + className : "")}
      data-state={state}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
