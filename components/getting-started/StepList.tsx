"use client";

import Icon from "@/components/site/Icon";
import type { GsStep, Run } from "@/lib/data/gettingStarted";
import { useState } from "react";

/* "The sequence": five rows that open to show more (the same accordion as the
   home page's Our Process). */

function Runs({ runs }: { runs: Run[] }) {
  return (
    <>
      {runs.map((r, i) =>
        typeof r === "string" ? (
          r
        ) : (
          <span className="unverified" key={i}>
            {r.unverified}
          </span>
        ),
      )}
    </>
  );
}

function StepRow({ step }: { step: GsStep }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={"prow" + (open ? " open" : "")} data-prow="">
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="num" data-pnum="">
          {step.num}
        </span>
        <span className="ttl" data-ptitle="">
          <Icon name={step.icon} />
          <span>{step.title}</span>
        </span>
        <span className="bdy" data-pbody="">
          {step.body}
        </span>
        <span className="caret" aria-hidden="true" style={{ opacity: 1 }}>
          {open ? "−" : "+"}
        </span>
      </button>
      <div className="pdetail">
        <div>
          <p>
            <Runs runs={step.detail} />
          </p>
        </div>
      </div>
    </div>
  );
}

export default function StepList({ steps }: { steps: GsStep[] }) {
  return (
    <div id="steps" style={{ borderTop: "1px solid var(--line)" }}>
      {steps.map((s) => (
        <StepRow step={s} key={s.num} />
      ))}
    </div>
  );
}
