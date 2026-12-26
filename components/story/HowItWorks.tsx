"use client";

import { STEPS } from "@/lib/home/content";
import { boxFlaps } from "@/lib/stb/box";
import { isReduced } from "@/lib/stb/motion";
import { useEffect, useRef } from "react";
import StoryBox from "./StoryBox";

/* How it works, as a street the box walks along. The page is complete
   without any motion: a box stands over each step, as it looks at that step.
   On a wide screen with motion allowed, one box replaces the four and walks
   from the school to the edge of the page as you scroll: its lid shuts, it
   gets its label, and it's checked in at the end. The scroll is never held. */

const WIDE = "(min-width: 1000px)";

export default function HowItWorks({
  street,
}: {
  street: { school: string; tree: string; lamp: string };
}) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || isReduced()) return;
    const mq = matchMedia(WIDE);
    const walker = el.querySelector<HTMLElement>(".hw-walker")!,
      box = walker.querySelector<HTMLElement>(".story-box")!,
      steps = Array.from(el.querySelectorAll<HTMLElement>(".hw-step"));
    let raf = 0,
      cur = 0,
      stage = -1,
      still: ReturnType<typeof setTimeout> | undefined;
    const NAMES = ["collect", "pack", "walk", "post"];
    function target() {
      const r = el!.getBoundingClientRect();
      // From the street coming into view to it sitting high on the screen.
      return Math.max(0, Math.min(1, (innerHeight * 0.62 - r.top) / (innerHeight * 0.62)));
    }
    function loop() {
      raf = 0;
      const t = target(),
        d = t - cur;
      cur = Math.abs(d) < 0.0008 ? t : cur + d * 0.14;
      const span = el!.clientWidth;
      walker.style.transform = "translate3d(" + (0.125 + 0.75 * cur) * span + "px,0,0)";
      const s = Math.min(3, Math.floor(cur * 3 + 0.16));
      if (s !== stage) {
        stage = s;
        box.dataset.state = NAMES[s];
        boxFlaps(box, s === 0);
        steps.forEach((n, i) => n.classList.toggle("is-done", i <= s));
      }
      if (Math.abs(d) > 0.002) {
        walker.classList.add("is-walking");
        clearTimeout(still);
        still = setTimeout(() => walker.classList.remove("is-walking"), 120);
      }
      if (cur !== t) raf = requestAnimationFrame(loop);
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    function start() {
      el!.classList.toggle("is-live", mq.matches);
      removeEventListener("scroll", kick);
      if (mq.matches) {
        addEventListener("scroll", kick, { passive: true });
        kick();
      }
    }
    start();
    mq.addEventListener("change", start);
    addEventListener("resize", kick);
    return () => {
      mq.removeEventListener("change", start);
      removeEventListener("scroll", kick);
      removeEventListener("resize", kick);
      cancelAnimationFrame(raf);
      clearTimeout(still);
    };
  }, []);

  return (
    <div className="hw" ref={root}>
      <div className="hw-street" aria-hidden="true">
        <span className="hw-thing is-school" dangerouslySetInnerHTML={{ __html: street.school }} />
        <span className="hw-thing is-tree" dangerouslySetInnerHTML={{ __html: street.tree }} />
        <span className="hw-thing is-lamp" dangerouslySetInnerHTML={{ __html: street.lamp }} />
        <span className="hw-thing is-tree-2" dangerouslySetInnerHTML={{ __html: street.tree }} />
      </div>
      <div className="hw-walker" aria-hidden="true">
        <StoryBox state="collect" />
      </div>
      <ol className="hw-steps">
        {STEPS.map((s, i) => (
          <li key={s.title} className="hw-step">
            <StoryBox
              className="hw-still"
              state={s.scene as "collect" | "pack" | "walk" | "post"}
            />
            <div className="hw-text">
              <span className="hw-n" aria-hidden="true">
                {i + 1}
              </span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
