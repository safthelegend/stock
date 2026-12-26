import { foodUse } from "@/lib/stb/foods";

/* The community fridge at the end of the trip, stocked. It's drawn with its
   door open; .is-shut swings the door closed (styles in home-late.css). */

const SHELVES =
  foodUse("juice", 96, 108, 0.36) +
  foodUse("milk", 130, 107, 0.36) +
  foodUse("orange", 172, 107, 0.36) +
  foodUse("banana", 106, 180, 0.38, -4) +
  foodUse("apple", 164, 173, 0.38, 4) +
  foodUse("carrot", 96, 240, 0.36, 6) +
  foodUse("milk", 131, 241, 0.36) +
  foodUse("apple", 172, 241, 0.36, -5);

export default function Fridge({ className }: { className?: string }) {
  return (
    <svg className={"fridge " + (className || "")} viewBox="-40 0 300 300" aria-hidden="true">
      <path className="fr-ln" d="M44 60 V292 M224 60 V292" strokeWidth="9" />
      <path className="fr-roof" d="M22 64 L134 16 L246 64 Z" />
      <rect className="fr-in" x="68" y="76" width="132" height="212" rx="10" />
      <g dangerouslySetInnerHTML={{ __html: SHELVES }} />
      <path className="fr-ln" d="M70 134 H198 M70 200 H198 M70 266 H198" />
      <rect className="fr-ln" x="68" y="76" width="132" height="212" rx="10" />
      <g className="fr-door">
        <rect x="68" y="76" width="132" height="212" rx="10" />
        <path className="fr-ln" d="M68 146 H200" />
        <path className="fr-ln" d="M184 98 V126 M184 164 V200" strokeWidth="8" />
        <path
          className="fr-heart"
          d="M128 250 C115 240 108 234 108 225 C108 218 113 214 119 214 C123 214 126 216 128 219 C130 216 133 214 137 214 C143 214 148 218 148 225 C148 234 141 240 128 250 Z"
        />
      </g>
    </svg>
  );
}
