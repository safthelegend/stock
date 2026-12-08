"use client";

import CardboardBox from "@/components/site/CardboardBox";
import { sceneLid } from "@/lib/stb/box";
import { isReduced } from "@/lib/stb/motion";
import { processScene, type SceneKey } from "@/lib/stb/scenes";
import { useEffect, useRef, type ReactNode } from "react";

/* The four steps: each with its process scene (the cardboard version), a
   rail that fills as you scroll with a little box riding it, the current
   step highlighted, its scene restarted and its box lid played in step
   with the loop; each step rises into place the first time it scrolls in. */

export interface TrackStepView {
  scene: SceneKey;
  /** the .trk-copy content */
  copy: ReactNode;
}

export default function TrackSteps({ steps }: { steps: TrackStepView[] }) {
  const listRef = useRef<HTMLOListElement>(null);
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = listRef.current,
      rail = railRef.current;
    if (!list || !rail) return;
    const reduced = isReduced();
    const stepEls = Array.from(list.querySelectorAll<HTMLElement>(".trk-step"));
    const nodes = stepEls.map((s) => s.querySelector<HTMLElement>(".trk-node")!);
    let stopLid = () => {};
    function playLid(step: HTMLElement) {
      stopLid();
      stopLid = sceneLid(step.querySelector(".trk-scene"), step.getAttribute("data-scene") || "");
    }
    // The rail runs from the first step's dot to the last one's.
    function nodeY(n: HTMLElement) {
      const r = n.getBoundingClientRect();
      return r.top + r.height / 2 - list!.getBoundingClientRect().top;
    }
    function sizeRail() {
      const a = nodeY(nodes[0]),
        b = nodeY(nodes[nodes.length - 1]);
      rail!.style.top = a + "px";
      rail!.style.height = Math.max(0, b - a) + "px";
    }
    /* The rail fills to the point level with 55% down the screen, and the
       last step whose dot has passed that point is current. Restarting a
       scene's animations plays its little story from the beginning. */
    let current = -1;
    function restartScene(svg: Element | null) {
      if (!svg) return;
      const els = svg.querySelectorAll<SVGElement>("*");
      els.forEach((n) => {
        n.style.animationName = "none";
      });
      void svg.getBoundingClientRect();
      els.forEach((n) => {
        n.style.animationName = "";
      });
    }
    function update() {
      const mark = innerHeight * 0.55,
        top = list!.getBoundingClientRect().top;
      const a = parseFloat(rail!.style.top) || 0,
        h = parseFloat(rail!.style.height) || 1;
      const fill = Math.max(0, Math.min(1, (mark - top - a) / h));
      rail!.style.setProperty("--fill", fill.toFixed(4));
      let now = 0;
      nodes.forEach((n, i) => {
        const r = n.getBoundingClientRect();
        if (r.top + r.height / 2 <= mark) now = i;
      });
      if (now !== current) {
        current = now;
        stepEls.forEach((s, i) => {
          s.classList.toggle("is-current", i === now);
          s.classList.toggle("is-past", i < now);
        });
        if (!reduced) {
          restartScene(stepEls[now].querySelector(".scene"));
          playLid(stepEls[now]);
        }
      }
    }
    let queued = false,
      raf = 0;
    const onScroll = () => {
      if (queued) return;
      queued = true;
      raf = requestAnimationFrame(() => {
        queued = false;
        update();
      });
    };
    const onResize = () => {
      sizeRail();
      onScroll();
    };
    sizeRail();
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize, { passive: true });
    addEventListener("load", onResize);
    // Each step rises into place the first time it scrolls in.
    let io: IntersectionObserver | undefined;
    if (!reduced && "IntersectionObserver" in window) {
      list.classList.add("is-armed");
      io = new IntersectionObserver(
        (es) => {
          es.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add("is-in");
              io!.unobserve(e.target);
            }
          });
        },
        { rootMargin: "0px 0px -12% 0px" },
      );
      stepEls.forEach((s) => io!.observe(s));
    }
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
      removeEventListener("load", onResize);
      cancelAnimationFrame(raf);
      io?.disconnect();
      stopLid();
    };
  }, []);

  return (
    <ol className="trk" id="trk" data-no-anchor="" ref={listRef}>
      <div className="trk-rail" aria-hidden="true" ref={railRef}>
        <span className="trk-fill"></span>
        <span className="trk-runner">
          <CardboardBox className="trk-rider" faceOnly tone="green" />
        </span>
      </div>
      {steps.map((s, i) => (
        <li className="trk-step" id={"step-" + (i + 1)} data-scene={s.scene} key={s.scene}>
          <span className="trk-node" aria-hidden="true">
            {i + 1}
          </span>
          <div className="trk-copy">{s.copy}</div>
          <div
            className="trk-scene postcard"
            aria-hidden="true"
            dangerouslySetInnerHTML={{
              __html: processScene(s.scene, { polished: true, id: "trk" + (i + 1) }),
            }}
          />
        </li>
      ))}
    </ol>
  );
}
