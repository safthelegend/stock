"use client";
/* The cardboard box mascot (box.js [data-box] slots / STB.box).
   <CardboardBox as="span" className="pick-box" tone="green" acc="hardhat" />
   renders <span class="pick-box" data-box><svg class="bx bx-tone-green">…</span>
   Every data-box option is a prop:
     tone="green" acc="tophat bowtie" | ["flag"] flag="#E8871E"
     items="apple milk banana" open face="happy|wow|lost" label="…"
     boxClassName="bx-main" (data-box-class)
     faceOnly tint="#hex" ink="#hex"   -> the small avatar (boxFace)
   Changing `open` swings the lid; changing `face` swaps it (no re-render of
   the drawing). A ref gets { svg, flaps(open), burst(ms?), hop(), setFace(f) }.
   Any other prop (aria-hidden, id, data-*, onClick…) goes on the wrapper. */
import {
  useEffect, useId, useImperativeHandle, useRef, useState,
  type HTMLAttributes, type Ref,
} from "react";
import {
  box, boxBurst, boxFace, boxFlaps, boxHop, boxSetFace, boxStop, svgOf,
  type BoxAccessory, type BoxFaceName, type BoxItem,
} from "@/lib/stb/box";

export interface CardboardBoxHandle {
  /** the <svg class="bx"> (null for faceOnly) */
  readonly svg: SVGSVGElement | null;
  flaps(open: boolean): void;
  burst(ms?: number): void;
  hop(): void;
  setFace(face: BoxFaceName): void;
}

export interface CardboardBoxProps extends Omit<HTMLAttributes<HTMLElement>, "dangerouslySetInnerHTML" | "children"> {
  as?: "span" | "div";
  tone?: "green";
  acc?: string | BoxAccessory[];
  flag?: string;
  items?: string | BoxItem[];
  open?: boolean;
  face?: BoxFaceName;
  label?: string;
  boxClassName?: string;
  faceOnly?: boolean;
  tint?: string;
  ink?: string;
  ref?: Ref<CardboardBoxHandle>;
}

export default function CardboardBox({
  as: Tag = "span", tone, acc, flag, items, open = false, face, label, boxClassName,
  faceOnly, tint, ink, ref, ...rest
}: CardboardBoxProps) {
  const id = useId();
  const host = useRef<HTMLElement>(null);
  const accKey = Array.isArray(acc) ? acc.join(" ") : acc || "";
  const itemsKey = Array.isArray(items) ? items.join(" ") : items || "";
  // open/face are applied imperatively after the first render, so read them once here.
  const [initial] = useState(() => ({ open, face }));
  const html = faceOnly
    ? boxFace({ tint, ink, tone, label })
    : box({ id, tone, acc: accKey, items: itemsKey, open: initial.open, face: initial.face, flag, label, cls: boxClassName });

  const seen = useRef({ open: initial.open, face: initial.face });
  useEffect(() => {
    if (faceOnly || open === seen.current.open) return;
    seen.current.open = open;
    boxFlaps(host.current, open);
  }, [open, faceOnly]);
  useEffect(() => {
    if (faceOnly || !face || face === seen.current.face) return;
    seen.current.face = face;
    boxSetFace(host.current, face);
  }, [face, faceOnly]);
  useEffect(() => {
    const el = host.current;
    return () => boxStop(el);
  }, []);

  useImperativeHandle(ref, () => ({
    get svg() { return svgOf(host.current); },
    flaps: (o: boolean) => boxFlaps(host.current, o),
    burst: (ms?: number) => boxBurst(host.current, ms),
    hop: () => boxHop(host.current),
    setFace: (f: BoxFaceName) => boxSetFace(host.current, f),
  }), []);

  return <Tag ref={host as never} data-box="" {...rest} dangerouslySetInnerHTML={{ __html: html }} />;
}
