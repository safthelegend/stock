import { boxFace } from "@/lib/stb/box";
import type { CSSProperties } from "react";

/* The mascot as a brick. <WallBoxDefs> draws it once; every <WallBox> after
   that is a light copy, coloured by its tint and ink. */
const ID = "wallbox";

export function WallBoxDefs() {
  return (
    <span
      hidden
      dangerouslySetInnerHTML={{
        __html: boxFace()
          .replace("<svg ", '<svg style="display:none" ')
          .replace(/>/, `><g id="${ID}">`)
          .replace("</svg>", "</g></svg>"),
      }}
    />
  );
}

export function WallBox({ tint, ink, title }: { tint?: string; ink?: string; title?: string }) {
  return (
    <svg
      viewBox="2 7 44 37"
      className="wall-box"
      style={{ "--bx-tint": tint, "--bx-ink": ink } as CSSProperties}
      aria-hidden="true"
    >
      {title && <title>{title}</title>}
      <use href={"#" + ID} />
    </svg>
  );
}
