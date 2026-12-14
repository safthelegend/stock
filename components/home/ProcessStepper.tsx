"use client";

import { STAGE_MS, STEPS } from "@/lib/home/content";
import { sceneLid } from "@/lib/stb/box";
import { isReduced } from "@/lib/stb/motion";
import { processScene } from "@/lib/stb/scenes";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";

/* ---------- Our Process: a stepper ---------- (mainpage.js)
   Four stages in a row, joined by one line. A pulsing green dot moves along
   it from stage to stage every STAGE_MS (one loop of a stage's scene), and
   the line fills in behind it. The current stage's scene (a postcard, the
   tracking page's polished drawing) plays from the start, its box lid in
   step; the others wait, dimmed. Pointing at a stage, or tapping its dot,
   jumps to it. Nothing moves until the section is on screen, and under
   reduced motion it stays on whichever stage was picked. */

/** Restarts a scene's CSS animations, so it plays its story from the beginning. */
function restartScene(svg: SVGSVGElement | null | undefined) {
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

export default function ProcessStepper() {
  const id = useId();
  const scenes = useMemo(
    () => STEPS.map((s, i) => processScene(s.scene, { polished: true, id: id + i })),
    [id],
  );
  const [stage, setStageState] = useState(0);
  const [inView, setInView] = useState(false);
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRefs = useRef<(HTMLDivElement | null)[]>([]);
  const held = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const stageRef = useRef(0);
  const inViewRef = useRef(false);

  const schedule = useCallback(function scheduleNextStage() {
    clearTimeout(timer.current);
    if (isReduced() || !inViewRef.current || held.current) return;
    timer.current = setTimeout(() => {
      const next = (stageRef.current + 1) % STEPS.length;
      stageRef.current = next;
      setStageState(next);
      scheduleNextStage();
    }, STAGE_MS);
  }, []);
  const setStage = useCallback(
    (i: number, byUser?: boolean) => {
      stageRef.current = i;
      setStageState(i);
      if (byUser) schedule(); // a tap restarts the clock on that stage
    },
    [schedule],
  );

  /* The current scene restarts whenever it changes or comes into view, and
     its box lid keeps time with it while on screen. */
  useEffect(() => {
    if (!isReduced()) restartScene(sceneRefs.current[stage]?.querySelector("svg"));
  }, [stage, inView]);
  useEffect(() => {
    if (isReduced() || !inView) return;
    const el = sceneRefs.current[stage];
    return sceneLid(el, STEPS[stage].scene);
  }, [stage, inView]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (!("IntersectionObserver" in window)) {
      inViewRef.current = true;
      setInView(true);
      schedule();
      return () => clearTimeout(timer.current);
    }
    const io = new IntersectionObserver(
      (es) => {
        const v = es[0].isIntersecting;
        inViewRef.current = v;
        setInView(v);
        if (v) schedule();
        else clearTimeout(timer.current);
      },
      { threshold: 0.3 },
    );
    io.observe(host);
    return () => {
      io.disconnect();
      clearTimeout(timer.current);
    };
  }, [schedule]);

  const onPointerOver = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const t = (e.target as Element).closest<HTMLElement>("[data-i]");
    if (!t || t.parentNode !== hostRef.current) return;
    held.current = true;
    clearTimeout(timer.current);
    const i = Number(t.getAttribute("data-i"));
    if (i !== stageRef.current) setStage(i);
  };
  const release = () => {
    held.current = false;
    schedule();
  };
  const hold = () => {
    held.current = true;
    clearTimeout(timer.current);
  };

  const col = (i: number) => ({ "--col": String(i + 1) }) as CSSProperties;
  return (
    <div
      className={"proc" + (inView ? " in-view" : "")}
      id="steps"
      data-no-anchor=""
      ref={hostRef}
      style={{ "--progress": (stage / (STEPS.length - 1)).toFixed(4) } as CSSProperties}
      onPointerOver={onPointerOver}
      onPointerLeave={release}
      onFocus={hold}
      onBlur={release}
    >
      <div className="proc-line" aria-hidden="true">
        <span className="proc-fill"></span>
        <span className="proc-runner">
          <span className="live-dot"></span>
        </span>
      </div>
      {STEPS.flatMap((s, i) => [
        <div
          key={"s" + i}
          ref={(el) => {
            sceneRefs.current[i] = el;
          }}
          className={"proc-scene postcard" + (i === stage ? " is-current" : "")}
          aria-hidden="true"
          data-scene={s.scene}
          data-i={i}
          style={col(i)}
          dangerouslySetInnerHTML={{ __html: scenes[i] }}
        />,
        <button
          key={"n" + i}
          type="button"
          className={
            "proc-node" + (i < stage ? " is-done" : "") + (i === stage ? " is-current" : "")
          }
          aria-label={"Step " + (i + 1) + " of " + STEPS.length + ": " + s.title}
          aria-current={i === stage ? "step" : undefined}
          data-i={i}
          style={col(i)}
          onClick={() => setStage(i, true)}
        >
          <span className="proc-dot" aria-hidden="true"></span>
          <span className="proc-short" aria-hidden="true">
            {s.label}
          </span>
        </button>,
        <div
          key={"t" + i}
          className={"proc-text" + (i === stage ? " is-current" : "")}
          data-i={i}
          style={col(i)}
        >
          <h3>{s.title}</h3>
          <p>{s.body}</p>
        </div>,
      ])}
    </div>
  );
}
