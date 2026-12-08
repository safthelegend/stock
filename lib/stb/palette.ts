import type { PaletteItem } from "@/lib/data/palette";

/* Command palette search (site.js fuzzy / markUp). */

/** Subsequence scoring: every needle character must appear in order.
    Consecutive and word-start hits score higher. null = no match. */
export function fuzzy(needle: string, hay: string): { score: number; hits: number[] } | null {
  const n = needle.toLowerCase(),
    h = hay.toLowerCase();
  if (!n) return { score: 0, hits: [] };
  const hits: number[] = [];
  let score = 0,
    hi = 0,
    streak = 0;
  for (let ni = 0; ni < n.length; ni++) {
    let found = -1;
    for (; hi < h.length; hi++)
      if (h[hi] === n[ni]) {
        found = hi;
        break;
      }
    if (found < 0) return null;
    const wordStart = found === 0 || /[^a-z0-9]/.test(h[found - 1]);
    streak = hits.length && found === hits[hits.length - 1] + 1 ? streak + 1 : 0;
    score += 1 + streak * 2 + (wordStart ? 3 : 0);
    hits.push(found);
    hi = found + 1;
  }
  score -= hits[0] * 0.05;
  return { score, hits };
}

export interface PaletteResult<T extends PaletteItem = PaletteItem> {
  it: T;
  hits: number[];
  score: number;
}

/** Ranks items for a query (all items, in order, for an empty query). */
export function searchPalette<T extends PaletteItem>(items: T[], q: string): PaletteResult<T>[] {
  if (!q) return items.map((it) => ({ it, hits: [], score: 0 }));
  const out: PaletteResult<T>[] = [];
  items.forEach((it) => {
    let best: { score: number; hits: number[] } | null = null;
    [it.label, it.kind + " " + it.label, it.keywords || ""].forEach((field, idx) => {
      const r = fuzzy(q, field);
      if (r && (!best || r.score > best.score))
        best = { score: r.score, hits: idx === 0 ? r.hits : [] };
    });
    if (best)
      out.push({
        it,
        hits: (best as { hits: number[] }).hits,
        score: (best as { score: number }).score,
      });
  });
  out.sort((a, b) => b.score - a.score);
  return out;
}
