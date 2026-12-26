import { COLD, ICE_DROP_F, SAFE_MAX, type ColdReading } from "@/lib/home/content";
import { renderUnits } from "@/lib/stb/effects";
import { paintMascot } from "@/lib/stb/mascot";
import { easeOut, isReduced } from "@/lib/stb/motion";
import { makeColdMascot } from "./coldMascot";

const COLD_ICE: ColdReading[] = COLD.map((c) => ({
  t: c.t,
  note: c.note,
  temp: c.temp - ICE_DROP_F,
}));
const SVG_NS = "http://www.w3.org/2000/svg";
function svgEl<K extends keyof SVGElementTagNameMap>(
  name: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, name);
  for (const k in attrs) el.setAttribute(k, String(attrs[k]));
  return el;
}
function excursions(vals: number[]) {
  let n = 0;
  for (let i = 0; i < vals.length; i++)
    if (vals[i] > SAFE_MAX && (i === 0 || vals[i - 1] <= SAFE_MAX)) n++;
  return n;
}

export function mountColdChart(panel: HTMLDivElement) {
  const q = <T extends Element = HTMLElement>(sel: string) => panel.querySelector(sel) as T;
  const host = q("#coldSpark"),
    chart = q(".cold-chart"),
    mascotHost = q("#coldMascot");
  const verdictEl = q("#coldVerdict"),
    tagEl = q("#coldSimTag"),
    readingEl = q("#coldReading");
  const btn = q<HTMLButtonElement>("#coldIce"),
    statusEl = q("#coldIceStatus");
  const reduced = isReduced();
  const cleanups: (() => void)[] = [];

  const mascot = makeColdMascot(mascotHost, panel);
  cleanups.push(() => mascot.destroy());

  interface Pt {
    g: SVGGElement;
    hit: SVGCircleElement;
    dot: SVGCircleElement;
    tl: SVGTextElement;
  }
  interface Geo {
    W: number;
    H: number;
    px(i: number): number;
    py(t: number): number;
    yr: number;
    plotB: number;
    PAD_T: number;
    svg: SVGSVGElement;
    line: SVGPathElement;
    zone: SVGRectElement;
    pts: Pt[];
    pathFor(v: number[]): string;
    ruleBox: { x: number; y: number; w: number; h: number };
  }
  const cold = {
    sel: -1,
    ice: false,
    vals: COLD.map((c) => c.temp),
    drawn: false,
    morph: 0,
    draw: 0,
    g: null as Geo | null,
  };

  /* ---------- verdict + secondary reading ---------- */
  function renderVerdict() {
    const run = cold.ice ? COLD_ICE : COLD;
    const temps = run.map((c) => c.temp);
    const n = excursions(temps);
    let peak = 0;
    temps.forEach((t, i) => {
      if (t > temps[peak]) peak = i;
    });
    const safe = n === 0,
      times = n === 1 ? "once" : n + " times";
    if (cold.ice) {
      verdictEl.textContent = safe
        ? "With an ice pack: safe the whole trip"
        : "With an ice pack: still too warm " + times;
      tagEl.hidden = false;
    } else {
      if (safe) verdictEl.textContent = "Safe the whole trip";
      else
        verdictEl.innerHTML =
          "Too warm " + times + ': <span data-degf="' + temps[peak] + '"></span> at ' + run[peak].t;
      tagEl.hidden = true;
    }
    verdictEl.className = "cold-verdict " + (safe ? "is-safe" : "is-danger");
    renderUnits(verdictEl);
    mascot.mood(safe ? "inrange" : "danger");
    renderReading();
  }
  function renderReading() {
    if (cold.sel < 0) {
      readingEl.textContent = "Tap a point on the chart to see its reading.";
      return;
    }
    const c = (cold.ice ? COLD_ICE : COLD)[cold.sel];
    readingEl.innerHTML =
      "<b>" +
      c.t +
      "</b> · " +
      c.note +
      ' · <b><span data-degf="' +
      c.temp +
      '"></span></b>' +
      (cold.ice ? " simulated" : c.temp > SAFE_MAX ? " · too warm" : " · safe");
    renderUnits(readingEl);
  }

  /* ---------- build ---------- */
  function buildCold() {
    const W = Math.max(280, Math.round(host.clientWidth || 640));
    const narrow = W < 480;
    /* Desktop: the chart is as tall as the column beside it; never under 220. */
    let side = 0;
    if (!narrow && matchMedia("(min-width:641px)").matches) {
      const sEl = q(".cold-status");
      side = mascotHost.getBoundingClientRect().height + sEl.getBoundingClientRect().height + 4;
    }
    const H = Math.round(Math.max(220, Math.min(380, side)));
    const PAD_T = 18,
      PAD_B = narrow ? 58 : 48,
      PAD_X = narrow ? 40 : 56;
    const all = COLD.concat(COLD_ICE)
      .map((c) => c.temp)
      .concat([SAFE_MAX]);
    const lo = Math.min(...all) - 2,
      hi = Math.max(...all) + 2;
    const plotB = H - PAD_B,
      plotH = plotB - PAD_T,
      plotW = W - PAD_X * 2;
    const px = (i: number) => PAD_X + (i * plotW) / (COLD.length - 1);
    const py = (t: number) => PAD_T + ((hi - t) / (hi - lo)) * plotH;
    const yr = py(SAFE_MAX);

    const svg = svgEl("svg", {
      viewBox: "0 0 " + W + " " + H,
      width: W,
      height: H,
      class: "cold-spark" + (cold.ice ? " is-ice" : ""),
      role: "group",
      "aria-label":
        "Example trip, not a real delivery. Temperatures for box 0447: packed at 36 degrees, 38 on the way, 43 at the handoff, delivered at 39. Safe at 41 or below.",
    });
    const defs = svgEl("defs", {});
    /* Hard colour stop at the threshold: above it accent, below it brand. */
    const grad = svgEl("linearGradient", {
      id: "csGrad",
      gradientUnits: "userSpaceOnUse",
      x1: 0,
      y1: 0,
      x2: 0,
      y2: H,
    });
    const f = (yr / H).toFixed(4);
    grad.appendChild(svgEl("stop", { offset: 0, style: "stop-color:var(--accent-text)" }));
    grad.appendChild(svgEl("stop", { offset: f, style: "stop-color:var(--accent-text)" }));
    grad.appendChild(svgEl("stop", { offset: f, style: "stop-color:var(--brand)" }));
    grad.appendChild(svgEl("stop", { offset: 1, style: "stop-color:var(--brand)" }));
    defs.appendChild(grad);
    svg.appendChild(defs);

    const zone = svgEl("rect", { x: 0, y: 0, width: W, height: yr, class: "cs-zone" });
    svg.appendChild(zone);
    svg.appendChild(svgEl("line", { x1: 0, x2: W, y1: yr, y2: yr, class: "cs-threshold" }));
    const ruleLbl = svgEl("text", {
      x: W - 6,
      y: yr - 8,
      class: "cs-threshold-lbl",
      "text-anchor": "end",
    });
    ruleLbl.appendChild(document.createTextNode("safe ≤ "));
    ruleLbl.appendChild(svgEl("tspan", { "data-degf": SAFE_MAX }));
    svg.appendChild(ruleLbl);

    const pathFor = (vals: number[]) =>
      vals.map((t, i) => (i ? "L" : "M") + px(i).toFixed(1) + " " + py(t).toFixed(1)).join(" ");
    svg.appendChild(svgEl("path", { d: pathFor(COLD.map((c) => c.temp)), class: "cs-ghost" }));
    const line = svgEl("path", { d: pathFor(cold.vals), class: "cs-line", stroke: "url(#csGrad)" });
    svg.appendChild(line);

    const pts: Pt[] = COLD.map((c, i) => {
      const g = svgEl("g", {
        class: "cs-pt",
        tabindex: "0",
        role: "button",
        "aria-pressed": "false",
      });
      const hit = svgEl("circle", { cx: px(i), cy: 0, r: 16, class: "cs-hit" });
      const dot = svgEl("circle", { cx: px(i), cy: 0, class: "cs-dot" });
      const tl = svgEl("text", { x: px(i), y: 0, class: "cs-temp", "text-anchor": "middle" });
      const xl = svgEl("text", {
        x: px(i),
        y: plotB + 12 + 9,
        class: "cs-xlabel",
        "text-anchor": "middle",
      });
      const t1 = svgEl("tspan", { x: px(i) });
      t1.textContent = c.t;
      xl.appendChild(t1);
      /* On a phone each multi-word note stacks one word per line. */
      (narrow ? c.note.split(" ") : [c.note]).forEach((word, k) => {
        const t2 = svgEl("tspan", { x: px(i), dy: k ? 12 : 14, class: "cs-note" });
        t2.textContent = word;
        xl.appendChild(t2);
      });
      g.appendChild(hit);
      g.appendChild(dot);
      g.appendChild(tl);
      g.appendChild(xl);
      const select = () => {
        cold.sel = i;
        syncSelection();
        renderReading();
      };
      g.addEventListener("click", select);
      g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
          e.preventDefault();
          select();
        }
      });
      svg.appendChild(g);
      return { g, hit, dot, tl };
    });

    host.replaceChildren(svg);
    renderUnits(host);
    const rl = ruleLbl.getBBox();
    cold.g = {
      W,
      H,
      px,
      py,
      yr,
      plotB,
      PAD_T,
      svg,
      line,
      zone,
      pts,
      pathFor,
      ruleBox: { x: rl.x - 3, y: rl.y - 2, w: rl.width + 6, h: rl.height + 4 },
    };
    place(cold.vals);
    syncSelection();
  }

  /* Temp labels: above a point under the threshold, below one over it;
       flip if that would touch the threshold line or its label. */
  function labelY(i: number, t: number, y: number) {
    const G = cold.g!,
      x = G.px(i),
      halfW = 18,
      asc = 9,
      desc = 3;
    function clash(base: number) {
      const top = base - asc,
        bot = base + desc;
      if (top < G.yr + 3 && bot > G.yr - 3) return true;
      const r = G.ruleBox;
      if (x + halfW > r.x && x - halfW < r.x + r.w && bot > r.y && top < r.y + r.h) return true;
      if (top < 2 || bot > G.plotB + 8) return true;
      return false;
    }
    const above = y - 11,
      below = y + 19;
    const first = t <= SAFE_MAX ? above : below,
      second = t <= SAFE_MAX ? below : above;
    return !clash(first) ? first : !clash(second) ? second : first;
  }
  function place(vals: number[]) {
    const G = cold.g;
    if (!G) return;
    G.line.setAttribute("d", G.pathFor(vals));
    vals.forEach((t, i) => {
      const p = G.pts[i],
        y = G.py(t),
        danger = t > SAFE_MAX,
        shown = Math.round(t);
      p.dot.setAttribute("cy", y.toFixed(1));
      p.hit.setAttribute("cy", y.toFixed(1));
      p.dot.setAttribute("class", "cs-dot" + (danger ? " danger" : ""));
      p.tl.setAttribute("y", labelY(i, t, y).toFixed(1));
      p.tl.setAttribute("class", "cs-temp" + (danger ? " danger" : ""));
      if (p.tl.getAttribute("data-degf") !== String(shown)) {
        p.tl.setAttribute("data-degf", String(shown));
        renderUnits(p.g);
      }
      const c = (cold.ice ? COLD_ICE : COLD)[i];
      p.g.setAttribute(
        "aria-label",
        c.t +
          " " +
          c.note +
          ", " +
          c.temp +
          " degrees" +
          (cold.ice ? ", simulated" : "") +
          (c.temp > SAFE_MAX ? ", above threshold" : ""),
      );
    });
  }
  function syncSelection() {
    cold.g?.pts.forEach((p, i) => {
      p.g.classList.toggle("active", i === cold.sel);
      p.g.setAttribute("aria-pressed", i === cold.sel ? "true" : "false");
    });
  }

  /* ---------- draw-on: traces left to right; each point fades in as the
       line reaches it, and the danger band pulses once at the crossing. ---------- */
  function finishDraw() {
    cancelAnimationFrame(cold.draw);
    cold.drawn = true;
    if (!cold.g) return;
    cold.g.line.style.strokeDasharray = "";
    cold.g.line.style.strokeDashoffset = "";
    cold.g.pts.forEach((p) => p.g.classList.remove("cs-pending"));
  }
  function startDraw() {
    if (cold.drawn || !cold.g) return;
    if (reduced) {
      finishDraw();
      return;
    }
    const G = cold.g,
      L = G.line.getTotalLength();
    const vx = [0];
    let acc = 0,
      cross = -1;
    for (let i = 1; i < cold.vals.length; i++) {
      const ax = G.px(i - 1),
        ay = G.py(cold.vals[i - 1]),
        bx = G.px(i),
        by = G.py(cold.vals[i]);
      const seg = Math.hypot(bx - ax, by - ay);
      if (cross < 0 && cold.vals[i - 1] <= SAFE_MAX !== cold.vals[i] <= SAFE_MAX) {
        cross =
          (acc + (seg * (SAFE_MAX - cold.vals[i - 1])) / (cold.vals[i] - cold.vals[i - 1])) / L;
      }
      acc += seg;
      vx.push(acc / L);
    }
    G.line.style.strokeDasharray = String(L);
    G.line.style.strokeDashoffset = String(L);
    const t0 = performance.now(),
      dur = 1200;
    let pulsed = false;
    const tick = (now: number) => {
      const p = easeOut(Math.min(1, (now - t0) / dur));
      G.line.style.strokeDashoffset = (L * (1 - p)).toFixed(1);
      vx.forEach((fr, k) => {
        if (p >= fr - 0.001) G.pts[k].g.classList.remove("cs-pending");
      });
      if (!pulsed && cross >= 0 && p >= cross) {
        pulsed = true;
        G.zone.classList.remove("cs-pulse");
        void G.zone.getBBox();
        G.zone.classList.add("cs-pulse");
      }
      if (p < 1) cold.draw = requestAnimationFrame(tick);
      else finishDraw();
    };
    tick(t0);
  }

  /* ---------- ice-pack what-if ---------- */
  function morphTo(target: number[]) {
    cancelAnimationFrame(cold.morph);
    if (reduced) {
      cold.vals = target.slice();
      place(cold.vals);
      return;
    }
    const from = cold.vals.slice(),
      t0 = performance.now(),
      dur = 800;
    const tick = (now: number) => {
      const p = easeOut(Math.min(1, (now - t0) / dur));
      cold.vals = from.map((v, i) => v + (target[i] - v) * p);
      place(cold.vals);
      if (p < 1) cold.morph = requestAnimationFrame(tick);
      else {
        cold.vals = target.slice();
        place(cold.vals);
      }
    };
    tick(t0);
  }
  let icePack: HTMLSpanElement | null = null,
    frostTimer: ReturnType<typeof setTimeout> | undefined;
  function dropPoint() {
    /* Just above the run's peak, in panel coordinates. */
    const G = cold.g!;
    let peak = 0;
    COLD.forEach((c, i) => {
      if (c.temp > COLD[peak].temp) peak = i;
    });
    const sr = G.svg.getBoundingClientRect(),
      pr = panel!.getBoundingClientRect(),
      k = sr.width / G.W;
    return {
      x: sr.left - pr.left + G.px(peak) * k,
      y: sr.top - pr.top + Math.max(12, G.PAD_T - 2) * k,
    };
  }
  function frostBurst(x: number, y: number) {
    /* One burst at a time: a fast re-toggle replaces the last one. */
    panel!.querySelector(".cold-frost")?.remove();
    clearTimeout(frostTimer);
    if (reduced) return;
    const burst = document.createElement("span");
    burst.className = "cold-frost";
    burst.setAttribute("aria-hidden", "true");
    burst.style.left = x.toFixed(1) + "px";
    burst.style.top = y.toFixed(1) + "px";
    for (let n = 0; n < 10; n++) {
      const a = (n / 10) * Math.PI * 2 + Math.random() * 0.5,
        r = 22 + Math.random() * 22;
      const s = document.createElement("i");
      if (n % 3 === 0) s.className = "flake";
      s.style.setProperty("--dx", (Math.cos(a) * r).toFixed(1) + "px");
      s.style.setProperty("--dy", (Math.sin(a) * r).toFixed(1) + "px");
      s.style.animationDelay = (Math.random() * 60).toFixed(0) + "ms";
      burst.appendChild(s);
    }
    panel!.appendChild(burst);
    frostTimer = setTimeout(() => burst.remove(), 720);
  }
  mascot.onLand = () => {
    const m = mascot.mouth();
    frostBurst(m.x, m.y);
  };
  function iceVisual(on: boolean) {
    chart.classList.toggle("is-frost", on);
    panel!.querySelector(".cold-frost")?.remove();
    clearTimeout(frostTimer);
    /* 3D: the pack drops into the mascot's box; the frost bursts as it lands. */
    if (mascot.is3D) {
      mascot.ice(on);
      return;
    }
    if (reduced) return;
    /* Flat fallback: a small pack drops onto the chart instead. */
    if (!icePack) {
      icePack = document.createElement("span");
      icePack.className = "cold-icepack";
      icePack.setAttribute("aria-hidden", "true");
      icePack.innerHTML =
        '<svg viewBox="0 0 30 24" width="30" height="24"><rect x="1.5" y="3" width="27" height="19" rx="5" style="fill:var(--ice-soft);stroke:var(--ice)" stroke-width="1.5"/><path d="M15 7v11M10.2 9.7l9.6 5.6M10.2 15.3l9.6-5.6" style="stroke:var(--ice)" stroke-width="1.5" stroke-linecap="round"/></svg>';
      panel!.appendChild(icePack);
    }
    const d = dropPoint();
    icePack.style.left = d.x.toFixed(1) + "px";
    icePack.style.top = d.y.toFixed(1) + "px";
    icePack.style.setProperty("--drop", (-(d.y + 24)).toFixed(0) + "px");
    icePack.classList.remove("is-in", "is-out");
    void icePack.offsetWidth;
    icePack.classList.add(on ? "is-in" : "is-out");
    if (on) frostBurst(d.x, d.y + 8);
  }
  function setIce(on: boolean) {
    cold.ice = on;
    finishDraw();
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.querySelector(".cold-ice-lbl")!.textContent = on ? "Remove ice pack" : "Add ice pack";
    cold.g!.svg.classList.toggle("is-ice", on);
    renderVerdict();
    iceVisual(on);
    morphTo((on ? COLD_ICE : COLD).map((c) => c.temp));
    statusEl.textContent = on
      ? "Ice pack added. " +
        verdictEl.textContent +
        ". Simulated trip, every reading " +
        ICE_DROP_F +
        " degrees colder, not measured."
      : "Ice pack removed. Sample trip: " + verdictEl.textContent + ".";
  }
  btn.hidden = false;
  const onIce = () => {
    btn.classList.add("tried");
    setIce(!cold.ice);
  };
  btn.addEventListener("click", onIce);
  cleanups.push(() => btn.removeEventListener("click", onIce));

  /* ---------- tilt: pointer-follow perspective on the panel; mouse and
       pen only, never under reduced motion. ---------- */
  if (!reduced && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const MAX = 4;
    let raf = 0,
      rx = 0,
      ry = 0;
    const apply = () => {
      raf = 0;
      panel.style.transform =
        "perspective(1200px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = panel.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5,
        ny = (e.clientY - r.top) / r.height - 0.5;
      ry = Math.max(-MAX, Math.min(MAX, nx * 2 * MAX));
      rx = Math.max(-MAX, Math.min(MAX, -ny * 2 * MAX));
      panel.style.transition = "transform 120ms ease-out";
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      rx = 0;
      ry = 0;
      panel.style.transition = "transform 600ms cubic-bezier(0.16,1,0.3,1)";
      panel.style.transform = "perspective(1200px) rotateX(0deg) rotateY(0deg)";
    };
    panel.addEventListener("pointermove", onMove);
    panel.addEventListener("pointerleave", onLeave);
    cleanups.push(() => {
      cancelAnimationFrame(raf);
      panel.removeEventListener("pointermove", onMove);
      panel.removeEventListener("pointerleave", onLeave);
    });
  }

  buildCold();
  renderVerdict();
  if (!reduced) {
    cold.g!.pts.forEach((p) => p.g.classList.add("cs-pending"));
    cold.g!.line.style.strokeDasharray = "100000";
    cold.g!.line.style.strokeDashoffset = "100000";
  } else cold.drawn = true;
  if (!cold.drawn) {
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (es) => {
          es.forEach((e) => {
            if (e.isIntersecting) {
              io.disconnect();
              startDraw();
            }
          });
        },
        { threshold: 0.35 },
      );
      io.observe(panel);
      cleanups.push(() => io.disconnect());
    } else finishDraw();
  }
  /* Rebuilt at the new width on resize, keeping state. */
  let lastW = host.clientWidth,
    rt: ReturnType<typeof setTimeout> | undefined;
  const onResize = () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      const w = host.clientWidth;
      if (Math.abs(w - lastW) < 2) return;
      lastW = w;
      finishDraw();
      cancelAnimationFrame(cold.morph);
      cold.vals = (cold.ice ? COLD_ICE : COLD).map((c) => c.temp);
      buildCold();
      if (icePack && cold.ice) {
        const d = dropPoint();
        icePack.style.left = d.x + "px";
        icePack.style.top = d.y + "px";
      }
    }, 150);
  };
  addEventListener("resize", onResize, { passive: true });

  return () => {
    removeEventListener("resize", onResize);
    clearTimeout(rt);
    clearTimeout(frostTimer);
    cancelAnimationFrame(cold.draw);
    cancelAnimationFrame(cold.morph);
    cleanups.forEach((c) => c());
    icePack?.remove();
    panel.querySelector(".cold-frost")?.remove();
    host.replaceChildren();
    if (!mascotHost.classList.contains("is-danger")) {
      mascotHost.classList.add("is-danger");
      paintMascot(mascotHost.querySelector<SVGSVGElement>("svg"), "danger");
    }
    panel.style.transform = "";
    panel.style.transition = "";
  };
}
