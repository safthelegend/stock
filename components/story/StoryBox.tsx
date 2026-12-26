import CardboardBox from "@/components/site/CardboardBox";

/* The one box the home page follows, at each point of its trip: open and
   being filled, shut with its label on, walking, and checked in. */

export type StoryState = "collect" | "pack" | "walk" | "post";

export default function StoryBox({ state, className }: { state: StoryState; className?: string }) {
  return (
    <span className={"story-box" + (className ? " " + className : "")} data-state={state}>
      <svg className="story-legs" viewBox="0 0 420 90" aria-hidden="true">
        <g className="leg-a">
          <path className="ln" d="M98 0 V68" />
          <path className="shoe" d="M78 80 Q78 62 96 62 H106 Q126 62 126 76 Q126 80 122 80 Z" />
        </g>
        <g className="leg-b">
          <path className="ln" d="M322 0 V68" />
          <path className="shoe" d="M302 80 Q302 62 320 62 H330 Q350 62 350 76 Q350 80 346 80 Z" />
        </g>
      </svg>
      <CardboardBox tone="green" open={state === "collect"} items="apple milk banana" />
      <svg className="story-marks" viewBox="50 70 500 500" aria-hidden="true">
        <g className="story-label">
          <rect x="372" y="462" width="104" height="66" rx="7" />
          <path d="M386 479 H430 M386 493 H414" />
          <path d="M387 507 V516 M395 507 V516 M405 507 V516 M412 507 V516 M422 507 V516 M432 507 V516 M440 507 V516 M450 507 V516 M460 507 V516" />
        </g>
        <g className="story-check">
          <circle cx="440" cy="300" r="50" />
          <path d="M416 302 L434 320 L466 284" />
        </g>
      </svg>
    </span>
  );
}
