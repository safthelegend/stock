"use client";

import BoxFace from "@/components/site/BoxFace";
import CardboardBox from "@/components/site/CardboardBox";
import { logoVar } from "@/lib/data/emblems";
import { CREWS, schoolStamp, schoolTint, type CrewKey, type Person } from "@/lib/data/team";
import { isReduced } from "@/lib/stb/motion";
import { useEffect, useRef, useState, type CSSProperties } from "react";

/* The six crews on /team, each a grid of person cards (team.html).
   Tap, click or Enter a card to show what the role does; tap it again, tap
   another card, or press Escape to hide it. On a computer, hovering shows it
   too (CSS). Each tier's mascot rises up from behind its cards the first
   time the tier scrolls into view; with reduced motion it simply stays put. */

function Stamp({ school }: { school: string }) {
  const s = schoolStamp(school);
  if (s.kind === "initials")
    return (
      <span className="p-stamp is-initials" aria-hidden="true">
        {s.text}
      </span>
    );
  return (
    <span
      className={"p-stamp" + (s.emblem.wide ? " is-wide" : "")}
      aria-hidden="true"
      style={{ "--logo": logoVar(s.emblem) } as CSSProperties}
    />
  );
}

function PersonCard({
  p,
  id,
  open,
  onToggle,
}: {
  p: Person;
  id: string;
  open: boolean;
  onToggle: () => void;
}) {
  const t = schoolTint(p.school);
  const line = (p.line || "").trim();
  const face = (
    <>
      <span className="p-head">
        <BoxFace className="p-ava" tint={t.tint} ink={t.ink} />
        <span className="p-id">
          <span className="p-name">{p.name}</span>
          {p.role !== "Volunteer" && <span className="p-role">{p.role}</span>}
          {line && <span className="p-line">{line}</span>}
        </span>
        <Stamp school={p.school} />
      </span>
      <span className="p-foot">
        <span className="p-school">{p.school}</span>
        {p.about && (
          <span className="p-more" id={id}>
            {p.about}
          </span>
        )}
      </span>
    </>
  );
  // Nothing more to say about them: a plain card, not a button.
  if (!p.about) return <div className="person is-plain">{face}</div>;
  return (
    <button
      type="button"
      className={"person" + (open ? " is-open" : "")}
      aria-expanded={open}
      aria-describedby={id}
      onClick={onToggle}
    >
      {face}
      <span className="p-plus" aria-hidden="true" />
    </button>
  );
}

export default function TeamCrews() {
  const [openId, setOpenId] = useState<string | null>(null);
  const [peek, setPeek] = useState(false);
  const [inView, setInView] = useState<Partial<Record<CrewKey, true>>>({});
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenId(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (isReduced() || !("IntersectionObserver" in window) || !root.current) return;
    setPeek(true);
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const key = (en.target as HTMLElement).dataset.crew as CrewKey;
          setInView((v) => (v[key] ? v : { ...v, [key]: true }));
          io.unobserve(en.target);
        });
      },
      { rootMargin: "0px 0px -15% 0px", threshold: 0.1 },
    );
    root.current.querySelectorAll(".crew").forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, []);

  return (
    <div className={"wrap" + (peek ? " js-peek" : "")} ref={root}>
      <p className="team-hint">
        Hover over a card with a plus, or tap it on a phone, to see what they do.
      </p>

      {CREWS.map((c) => (
        <section
          key={c.key}
          className={"crew " + c.className + (inView[c.key] ? " is-in" : "")}
          data-crew={c.key}
          aria-labelledby={c.headingId}
          data-no-anchor=""
        >
          <span className="tier-anchor" id={c.anchor} />
          <div className="crew-head">
            <CardboardBox
              className="tier-mascot"
              data-tier={c.key}
              tone={c.box.tone}
              acc={c.box.acc}
              flag={c.box.flag}
              aria-hidden="true"
            />
            <h2 className="crew-title" id={c.headingId}>
              {c.title}
              {c.badge && (
                <>
                  {" "}
                  <span className="crew-count">{c.people.length}</span>
                </>
              )}
            </h2>
            {c.sub && <p className="crew-sub">{c.sub}</p>}
          </div>
          <ul className="crew-grid">
            {c.people.map((p, i) => {
              const id = "role-" + c.key + "-" + (i + 1);
              return (
                <li key={id}>
                  <PersonCard
                    p={p}
                    id={id}
                    open={openId === id}
                    onToggle={() => setOpenId((cur) => (cur === id ? null : id))}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
