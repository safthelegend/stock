/* The scissors drawn on the Our Why page (the cover's tag and the SNAP bar). */
export default function Snips({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 100 60" aria-hidden="true" focusable="false">
      <g className="bl-b">
        <path className="blade" d="M44 30.5 L3 31.5 Q0.5 30.8 3 29.6 L44 27.5 Z" />
        <path className="ring" d="M44 31 Q60 33 70 44" />
        <circle className="ring" cx="80" cy="47" r="10" />
      </g>
      <g className="bl-a">
        <path className="blade" d="M44 29.5 L3 28.5 Q0.5 29.2 3 30.4 L44 32.5 Z" />
        <path className="ring" d="M44 29 Q60 27 70 16" />
        <circle className="ring" cx="80" cy="13" r="10" />
      </g>
      <circle className="pin" cx="41" cy="30" r="2.4" />
    </svg>
  );
}
