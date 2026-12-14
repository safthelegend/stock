"use client";

import CardboardBox from "@/components/site/CardboardBox";
import { COVER_STICKERS } from "@/lib/data/partners";
import { isReduced } from "@/lib/stb/motion";
import { useEffect, useRef, type CSSProperties } from "react";

/* The cover's box, plastered in stickers (partners.html #stkArt). Two slap
   onto the box as the page arrives; the rest go on one by one as you scroll
   down the cover, and peel back off if you scroll up again. With reduced
   motion they're simply all there. */

const FIRST = 2;

export default function StickerBox() {
  const art = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = art.current;
    const cover = el?.closest<HTMLElement>(".cover");
    const stk = el ? Array.from(el.querySelectorAll<HTMLElement>(".stk")) : [];
    // Rendered armed (stickers off) so they never flash before slapping on;
    // without motion they're simply all there.
    if (!el || !cover || !stk.length || isReduced()) {
      el?.classList.remove("armed");
      return;
    }
    const n = stk.length;
    let shown = 0,
      base = 0,
      ticking = false,
      raf = 0;
    const thump = () => {
      el.classList.remove("is-thump");
      void el.offsetWidth;
      el.classList.add("is-thump");
    };
    const show = (k: number) => {
      if (k === shown) return;
      if (k > shown) thump();
      stk.forEach((s, i) => s.classList.toggle("on", i < k));
      shown = k;
    };
    const want = () => {
      const p = Math.max(0, Math.min(1, scrollY / (cover.offsetHeight * 0.45)));
      return Math.min(n, base + Math.ceil(p * (n - FIRST)));
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      raf = requestAnimationFrame(() => {
        ticking = false;
        show(want());
      });
    };
    addEventListener("scroll", onScroll, { passive: true });
    const t1 = setTimeout(() => {
      base = Math.max(base, 1);
      show(Math.max(shown, want()));
    }, 500);
    const t2 = setTimeout(() => {
      base = FIRST;
      show(Math.max(shown, want()));
    }, 820);
    return () => {
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      clearTimeout(t2);
      el.classList.remove("is-thump");
    };
  }, []);

  return (
    <div className="cover-art stk-art armed" id="stkArt" ref={art}>
      <div className="stk-body">
        <CardboardBox
          as="div"
          boxClassName="bx-main"
          label="The Stock The Block mascot, a cardboard box covered in stickers from the organizations and newsrooms it works with"
        />
        {COVER_STICKERS.map((s) => (
          <span
            key={s.mark}
            aria-hidden="true"
            className={"stk" + (s.round ? " round" : "") + (s.peel ? " peel" : "")}
            style={
              {
                "--x": s.x,
                "--y": s.y,
                "--w": s.w,
                "--r": s.r + "deg",
                "--si": s.si,
                ...(s.ar !== undefined && { "--ar": s.ar }),
                ...(s.sb && { "--sb": s.sb }),
                ...(s.pad !== undefined && { "--pad": s.pad }),
              } as CSSProperties
            }
          >
            <span className={"endorse-mark " + s.mark} />
          </span>
        ))}
      </div>
    </div>
  );
}
