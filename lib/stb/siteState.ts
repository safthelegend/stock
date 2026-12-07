/* ============================================================================
   The one school-site filter (site.js siteState / onSiteState /
   matchesSiteState). The home page's list and the network map both read it,
   so filtering either filters both. A tiny external store:

     const [state, setState] = useSiteState();   // React (lib/stb/useSiteState)
     setSiteState({ status: "active" });         // anywhere
     onSiteState(fn)  -> unsubscribe              // imperative (Leaflet code)
     matchesSiteState(site, state?)               // the filter predicate
     SITES.filter((s) => matchesSiteState(s, state))
   ============================================================================ */
import type { Borough, SiteStatusKey } from "@/lib/data/sites";

export interface SiteState {
  status: SiteStatusKey | "all";
  borough: Borough | "all";
}

export const INITIAL_SITE_STATE: SiteState = { status: "all", borough: "all" };
let state: SiteState = INITIAL_SITE_STATE;
const listeners = new Set<(s: SiteState) => void>();

export function getSiteState(): SiteState { return state; }

export function setSiteState(patch: Partial<SiteState>): void {
  const next = { ...state, ...patch };
  if (next.status === state.status && next.borough === state.borough) return;
  state = next;
  listeners.forEach((l) => l(state));
}

/** Calls fn after every change. Returns an unsubscribe (call it on unmount). */
export function onSiteState(fn: (s: SiteState) => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export function matchesSiteState(r: { status: string; borough: string }, s: SiteState = state): boolean {
  return (s.status === "all" || r.status === s.status) && (s.borough === "all" || r.borough === s.borough);
}

/** Back to "all / all" (e.g. when the home page unmounts, if you want). */
export function resetSiteState(): void { setSiteState(INITIAL_SITE_STATE); }
