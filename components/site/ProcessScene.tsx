"use client";
/* One process scene (collect / pack / walk / post), site.js processScene.
   polished: the cardboard-box version (box.js polishScene) used by the
   tracking page; lid: also play that box's lid in step with the loop
   (box.js sceneLid). Animation is driven by styles/scenes.css: set
   --play: running on an ancestor (or style) to run it. */
import { useEffect, useId, useMemo, useRef, type CSSProperties } from "react";
import { processScene, type SceneKey } from "@/lib/stb/scenes";
import { sceneLid } from "@/lib/stb/box";

export interface ProcessSceneProps {
  name: SceneKey;
  polished?: boolean;
  /** run the polished box's lid loop (needs polished) */
  lid?: boolean;
  /** wrapper element classes (the <svg> itself is "scene sc-<name>") */
  className?: string;
  style?: CSSProperties;
  as?: "div" | "span";
}

export default function ProcessScene({ name, polished, lid, className, style, as: Tag = "div" }: ProcessSceneProps) {
  const id = useId();
  const html = useMemo(() => processScene(name, { polished, id }), [name, polished, id]);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!lid || !polished || !ref.current) return;
    return sceneLid(ref.current, name);
  }, [lid, polished, name]);
  return <Tag ref={ref as never} className={className} style={style} dangerouslySetInnerHTML={{ __html: html }} />;
}
