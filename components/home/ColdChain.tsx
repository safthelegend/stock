"use client";

import { mountColdChart } from "@/lib/home/coldChart";
import { mascotSVG } from "@/lib/stb/mascot";
import { useEffect, useRef } from "react";

const mascotHtml = mascotSVG("danger", { solid: true });

export default function ColdChain() {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (panelRef.current) return mountColdChart(panelRef.current);
  }, []);

  return (
    <div className="cold-panel" data-reveal="" ref={panelRef}>
      <div
        id="coldMascot"
        className="cold-mascot is-danger"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: mascotHtml }}
      />
      <div className="cold-status">
        <p id="coldVerdict" className="cold-verdict is-danger">
          Too warm once: 43°F at 2:28 pm
        </p>
        <p id="coldSimTag" className="cold-sim-tag" hidden>
          simulated, not measured
        </p>
        <p id="coldReading" className="cold-reading" aria-live="polite"></p>
        <p className="cold-run">Sample trip · box 0447</p>
        <p className="cold-tag">an example, not a real delivery</p>
        <button type="button" id="coldIce" className="cold-ice" aria-pressed="false" hidden>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M12 2v20M4.2 7l15.6 10M4.2 17l15.6-10" />
            <path d="M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5" />
          </svg>
          <span className="cold-ice-lbl">Add ice pack</span>
          <span className="try" aria-hidden="true">
            Try it
          </span>
        </button>
        <p id="coldIceStatus" className="vh" role="status" aria-live="polite"></p>
      </div>
      <div className="cold-chart">
        <div id="coldSpark"></div>
      </div>
    </div>
  );
}
