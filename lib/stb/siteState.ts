import type { Borough, SiteStatusKey } from "@/lib/data/sites";

export interface SiteState {
  status: SiteStatusKey | "all";
  borough: Borough | "all";
}

const INITIAL_SITE_STATE: SiteState = { status: "all", borough: "all" };
const state: SiteState = INITIAL_SITE_STATE;
const listeners = new Set<(s: SiteState) => void>();

/** Calls fn after every change. Returns an unsubscribe (call it on unmount). */
export function onSiteState(fn: (s: SiteState) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function matchesSiteState(
  r: { status: string; borough: string },
  s: SiteState = state,
): boolean {
  return (
    (s.status === "all" || r.status === s.status) &&
    (s.borough === "all" || r.borough === s.borough)
  );
}
