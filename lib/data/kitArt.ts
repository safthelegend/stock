/* The four drawings on the Getting Started page (people, a route, a partner
   site, the sensor): they pop out of the cover box, and sit again beside
   "What you'll need". Decorative SVG, verbatim from the old page; "__PAT__"
   is the awning pattern's id, unique per copy. */
export type KitArtKey = "people" | "route" | "site" | "sensor";

export const KIT_ART: Record<KitArtKey, { viewBox: string; inner: string }> = {
  people: {
    viewBox: "0 0 100 80",
    inner:
      '<g transform="translate(26 -2)" style="--bx-tint:#CFE6B5"><g transform="scale(0.13006) translate(-115.5 -202)"><path class="bxm-lid" d="M167 245.9 L132.4 273.1 L467.6 273.1 L433 245.9 Z"/><path class="bxm-lid bxm-lid-shade" d="M167 245.9 L132.4 273.1 L467.6 273.1 L433 245.9 Z"/><path class="bxm-body" d="M132.8 289.7 L467.2 289.7 L467.6 273.1 L132.4 273.1 Z"/><path class="bxm-body" d="M139.8 527.2 L460.2 527.2 L467.2 289.7 L132.8 289.7 Z"/><g class="bxm-eyes"><path d="M209 438.1 L244.1 409.4 L280.8 438.1"/><path d="M327.8 438.1 L362.9 409.4 L399.7 438.1"/></g><path class="bxm-smile" d="M263.3 462.2 Q305.7 485.4 346.8 462.2"/></g></g><g transform="translate(2 35)" style="--bx-tint:#F4D9A8"><g transform="scale(0.13006) translate(-115.5 -202)"><path class="bxm-lid" d="M167 245.9 L132.4 273.1 L467.6 273.1 L433 245.9 Z"/><path class="bxm-lid bxm-lid-shade" d="M167 245.9 L132.4 273.1 L467.6 273.1 L433 245.9 Z"/><path class="bxm-body" d="M132.8 289.7 L467.2 289.7 L467.6 273.1 L132.4 273.1 Z"/><path class="bxm-body" d="M139.8 527.2 L460.2 527.2 L467.2 289.7 L132.8 289.7 Z"/><g class="bxm-eyes"><path d="M209 438.1 L244.1 409.4 L280.8 438.1"/><path d="M327.8 438.1 L362.9 409.4 L399.7 438.1"/></g><path class="bxm-smile" d="M263.3 462.2 Q305.7 485.4 346.8 462.2"/></g></g><g transform="translate(50 35)" style="--bx-tint:#BFDDF2"><g transform="scale(0.13006) translate(-115.5 -202)"><path class="bxm-lid" d="M167 245.9 L132.4 273.1 L467.6 273.1 L433 245.9 Z"/><path class="bxm-lid bxm-lid-shade" d="M167 245.9 L132.4 273.1 L467.6 273.1 L433 245.9 Z"/><path class="bxm-body" d="M132.8 289.7 L467.2 289.7 L467.6 273.1 L132.4 273.1 Z"/><path class="bxm-body" d="M139.8 527.2 L460.2 527.2 L467.2 289.7 L132.8 289.7 Z"/><g class="bxm-eyes"><path d="M209 438.1 L244.1 409.4 L280.8 438.1"/><path d="M327.8 438.1 L362.9 409.4 L399.7 438.1"/></g><path class="bxm-smile" d="M263.3 462.2 Q305.7 485.4 346.8 462.2"/></g></g>',
  },
  route: {
    viewBox: "0 0 120 96",
    inner:
      '<g stroke="#22391A" stroke-width="4" stroke-linejoin="round">\n              <path d="M8 18 L44 10 L44 84 L8 92 Z" fill="#CFE6B5"/><path d="M44 10 L80 18 L80 92 L44 84 Z" fill="#B5D398"/><path d="M80 18 L114 10 L114 84 L80 92 Z" fill="#CFE6B5"/></g>\n              <path d="M18 76 C32 66 36 46 56 52 S84 66 96 40" fill="none" stroke="#E8871E" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="7 7"/>\n              <path d="M96 44 L88 30 A10 10 0 1 1 104 30 Z" fill="#E8871E" stroke="#22391A" stroke-width="4" stroke-linejoin="round"/><circle cx="96" cy="23" r="3.6" fill="#FFF1D9"/>',
  },
  site: {
    viewBox: "0 0 112 100",
    inner:
      '<defs><pattern id="__PAT__" width="22" height="20" patternUnits="userSpaceOnUse"><rect width="11" height="20" fill="#E8871E"/><rect x="11" width="11" height="20" fill="#FFF1D9"/></pattern></defs>\n              <g stroke="#22391A" stroke-width="4" stroke-linejoin="round"><rect x="12" y="38" width="88" height="56" fill="#FFF1D9"/>\n              <rect x="6" y="14" width="100" height="22" rx="3" fill="#2E5A22"/>\n              <path d="M8 36 H104 V48 Q98 56 92 48 Q86 56 80 48 Q74 56 68 48 Q62 56 56 48 Q50 56 44 48 Q38 56 32 48 Q26 56 20 48 Q14 56 8 48 Z" fill="url(#__PAT__)"/>\n              <rect x="46" y="62" width="20" height="32" fill="#CB9152"/><rect x="20" y="62" width="18" height="16" fill="#CFE6B5"/><rect x="74" y="62" width="18" height="16" fill="#CFE6B5"/></g>\n              <path d="M44 25 H68" stroke="#EAF2DE" stroke-width="4" stroke-linecap="round"/>',
  },
  sensor: {
    viewBox: "0 0 122 92",
    inner:
      '<path d="M70 50 C88 50 86 74 102 74" fill="none" stroke="#22391A" stroke-width="4" stroke-linecap="round"/>\n              <path d="M101 72 L115 86" stroke="#22391A" stroke-width="11" stroke-linecap="round"/><path d="M101 72 L115 86" stroke="#D9DEE0" stroke-width="5" stroke-linecap="round"/>\n              <g stroke="#22391A" stroke-width="4" stroke-linejoin="round"><rect x="6" y="14" width="66" height="54" rx="11" fill="#2E5A22"/><rect x="16" y="24" width="46" height="22" rx="4" fill="#CFE6B5" stroke-width="3"/></g>\n              <path d="M21 39 L29 32 L35 36 L43 28 L51 34 L57 31" fill="none" stroke="#2E5A22" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>\n              <circle cx="60" cy="57" r="4.5" fill="#E8871E" stroke="#22391A" stroke-width="2"/>',
  },
};
