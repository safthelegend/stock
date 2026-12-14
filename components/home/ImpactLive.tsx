"use client";

import { IMPACT_TYPED } from "@/lib/home/content";
import { fetchPublicLog, type PublicLogRow } from "@/lib/publicLog";
import { isReduced } from "@/lib/stb/motion";
import { useEffect } from "react";

/* ---------- live impact: the hero card (#impact) and Our Impact (#metrics) ----------
   (mainpage.js) Both read the public delivery log. The totals come fast
   first, from one plain request (fetchPublicLog), then a Firestore
   onSnapshot listener keeps them live, so they move the moment an admin
   verifies a delivery ("verified" = accepted, the log page's rule). Until
   then the page holds the best totals it has: the typed ones in the markup
   (IMPACT_TYPED) or, if newer, the ones this browser saw last time. The hero
   number stays hidden (.is-waiting) until real totals arrive (or 1.5 s) and
   then counts up; the Our Impact numbers count up the first time they
   scroll into view. If nothing loads, both keep the best totals they have
   and stop saying "live".

   Renders nothing: it drives the server-rendered markup (by id) in place,
   writing the counting numbers straight to the DOM every frame. */

const fmtN = (n: number) => n.toLocaleString("en-US");
const easeOutCubic = (p: number) => 1 - Math.pow(1 - p, 3);
const CACHE = "stb-impact";

interface Counter {
  start(): void;
  set(v: number): void;
  value(): number;
  text(): string;
  stop(): void;
}

/** A number that counts to its value: from zero when start() is called, then
    from wherever it is when the value changes. */
function counter(
  el: HTMLElement,
  opts: { dur?: number; ease?: (p: number) => number } = {},
): Counter {
  const dur = opts.dur || 1500,
    ease = opts.ease || easeOutCubic;
  let goal = parseFloat((el.textContent || "").replace(/,/g, "")) || 0,
    shown = goal,
    raf = 0,
    started = false;
  const fmt = (v: number) => {
    const dp = goal % 1 ? 1 : 0;
    return v.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp });
  };
  function run(from: number) {
    if (raf) cancelAnimationFrame(raf);
    if (isReduced()) {
      raf = 0;
      shown = goal;
      el.textContent = fmt(goal);
      return;
    }
    /* The clock starts on the first frame actually drawn. */
    let t0: number | null = null;
    const tick = (now: number) => {
      if (t0 === null) t0 = now;
      const p = Math.min((now - t0) / dur, 1);
      shown = from + (goal - from) * ease(p);
      el.textContent = fmt(p < 1 ? shown : goal);
      raf = p < 1 ? requestAnimationFrame(tick) : 0;
    };
    raf = requestAnimationFrame(tick);
  }
  return {
    start() {
      if (started) return;
      started = true;
      run(0);
    },
    set(v) {
      if (v === goal) return;
      goal = v;
      if (started) run(shown);
      else {
        shown = v;
        el.textContent = fmt(v);
      }
    },
    value: () => goal,
    text: () => fmt(goal),
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}

/** "October 3rd, 2026" */
function longDate(d: Date) {
  const n = d.getDate(),
    v = n % 100,
    suf = ["th", "st", "nd", "rd"];
  return (
    d.toLocaleDateString("en-US", { month: "long" }) +
    " " +
    n +
    (suf[(v - 20) % 10] || suf[v] || suf[0]) +
    ", " +
    d.getFullYear()
  );
}

export default function ImpactLive() {
  useEffect(() => {
    const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
      document.getElementById(id) as T | null;
    const card = $("impact"),
      metrics = $("metrics"),
      metricsLive = $("metricsLive");
    if (!card && !metrics) return;
    const cleanups: (() => void)[] = [];
    const reduced = isReduced();

    /* ----- hero card: races through the first few hundred pounds, then
       settles over the last second, like a meter. ----- */
    const numEl = $("impactLbs"),
      figEl = card?.querySelector<HTMLElement>(".impact-fig") || null;
    const heroLbs =
      card && numEl ? counter(numEl, { dur: 2600, ease: (p) => 1 - Math.pow(1 - p, 5) }) : null;
    const countEl = $("impactCount"),
      wordEl = $("impactCountWord"),
      dateEl = $("impactDate");
    const liveText = $("impactLiveText"),
      sr = $("impactSR");
    if (heroLbs) cleanups.push(heroLbs.stop);

    /* The number and "lbs" shrink together when the total is too wide for
       the card (--fit), sized for the final total; 10,000+ is "is-long". */
    function fitNumber() {
      if (!card || !figEl || !numEl || !heroLbs) return;
      const keep = numEl.textContent,
        final = heroLbs.text();
      card.classList.toggle("is-long", final.replace(/\D/g, "").length > 4);
      numEl.textContent = final;
      figEl.style.setProperty("--fit", "1");
      const have = figEl.clientWidth,
        need = figEl.scrollWidth;
      figEl.style.setProperty(
        "--fit",
        need > have && have > 0 ? Math.max(0.5, (have / need) * 0.97).toFixed(3) : "1",
      );
      numEl.textContent = keep;
    }
    if (card) {
      fitNumber();
      addEventListener("resize", fitNumber, { passive: true });
      cleanups.push(() => removeEventListener("resize", fitNumber));
      document.fonts?.ready.then(() => {
        if (!dead) fitNumber();
      });
    }

    /* ----- Our Impact: every number counts up once, when the row first
       scrolls into view, and each icon plays its animation. ----- */
    const mCounters: Record<string, Counter> = {};
    if (metrics) {
      metrics.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
        const c = counter(el);
        mCounters[el.id || el.getAttribute("data-count")!] = c;
        cleanups.push(c.stop);
      });
      const timers: ReturnType<typeof setTimeout>[] = [];
      const reveal = () => {
        metrics.classList.add("is-in");
        Object.keys(mCounters).forEach((k, n) => {
          timers.push(setTimeout(() => mCounters[k].start(), n * 120));
        });
      };
      cleanups.push(() => timers.forEach(clearTimeout));
      if (reduced || !("IntersectionObserver" in window)) reveal();
      else {
        const io = new IntersectionObserver(
          (es) => {
            if (es[0].isIntersecting) {
              io.disconnect();
              reveal();
            }
          },
          { threshold: 0.35 },
        );
        io.observe(metrics);
        cleanups.push(() => io.disconnect());
      }
    }

    function setState(state: string, text: string) {
      if (card) {
        card.setAttribute("data-state", state);
        if (liveText) liveText.textContent = text;
      }
      metricsLive?.setAttribute("data-state", state);
    }
    function showTotals(lbs: number, count: number, at: Date) {
      if (card && heroLbs) {
        if (countEl) countEl.textContent = fmtN(count);
        if (wordEl) wordEl.textContent = count === 1 ? "verified delivery" : "verified deliveries";
        if (dateEl) dateEl.textContent = longDate(at);
        heroLbs.set(lbs);
        fitNumber();
      }
      mCounters.metricDeliveries?.set(count);
      // Our Impact shows pounds by the hundred, with a plus: 1,017 is "1,000+".
      mCounters.metricLbs?.set(lbs >= 100 ? Math.floor(lbs / 100) * 100 : lbs);
    }

    // This browser's last totals, if they're newer than the typed ones.
    try {
      const last = JSON.parse(localStorage.getItem(CACHE) || "null");
      const typedAt = new Date(IMPACT_TYPED.at + "T23:59:59").getTime();
      if (
        last &&
        typeof last.lbs === "number" &&
        typeof last.count === "number" &&
        last.at > typedAt
      )
        showTotals(last.lbs, last.count, new Date(last.at));
    } catch {
      /* storage blocked: the typed totals stand */
    }

    let revealed = false,
      dead = false;
    function revealHero() {
      if (revealed || !card || !heroLbs) return;
      revealed = true;
      card.classList.remove("is-waiting");
      heroLbs.start();
    }
    if (card) {
      card.classList.add("is-waiting");
      const t = setTimeout(revealHero, 1500);
      cleanups.push(() => clearTimeout(t));
    }

    let loaded = false;
    function update(rows: Record<string, unknown>[]) {
      const ok = rows.filter(
        (r) =>
          r.status === "accepted" &&
          typeof r.date === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(r.date) &&
          typeof r.weightLbs === "number" &&
          typeof r.foods === "number",
      );
      const lbs = Math.round(ok.reduce((t, r) => t + (r.weightLbs as number), 0) * 10) / 10;
      const grew = loaded && revealed && !!heroLbs && lbs > heroLbs.value();
      loaded = true;
      if (grew && card) {
        // A delivery was just verified while the page was open.
        card.classList.remove("is-bump");
        void card.offsetWidth;
        card.classList.add("is-bump");
        if (sr)
          sr.textContent =
            lbs.toLocaleString("en-US") +
            " pounds of food waste eliminated, from " +
            ok.length +
            (ok.length === 1 ? " verified delivery." : " verified deliveries.");
      }
      showTotals(lbs, ok.length, new Date());
      try {
        localStorage.setItem(CACHE, JSON.stringify({ lbs, count: ok.length, at: Date.now() }));
      } catch {
        /* fine */
      }
      revealHero();
    }

    /* Fast first, then live. Once Firestore has delivered, the quick
       fetch's answer (if later) is ignored. */
    let live = false;
    const ac = new AbortController();
    cleanups.push(() => ac.abort());
    setState("connecting", "Loading latest");
    fetchPublicLog(ac.signal)
      .then((rows: PublicLogRow[]) => {
        if (live || dead) return;
        update(rows);
        setState("fresh", "Up to date");
      })
      .catch((err: Error) => {
        if (!dead) console.warn("Impact totals, quick fetch:", err.message || err);
      });

    let unsub: (() => void) | null = null;
    Promise.all([import("firebase/firestore"), import("@/lib/firebase")])
      .then(([fs, fb]) => {
        if (dead) return;
        unsub = fs.onSnapshot(
          fs.collection(fb.getDb(), "publicLog"),
          (snap) => {
            live = true;
            setState("live", "Updating live");
            update(snap.docs.map((d) => d.data()));
          },
          (err) => {
            console.warn("Live impact counter:", err.code || err);
            if (loaded) setState("fresh", "Up to date");
            else setState("offline", "Live updates paused");
          },
        );
      })
      .catch(() => {
        if (!dead && !loaded) setState("offline", "Live updates unavailable");
      });

    return () => {
      dead = true;
      unsub?.();
      cleanups.forEach((c) => c());
    };
  }, []);
  return null;
}
