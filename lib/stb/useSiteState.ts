"use client";
import { useSyncExternalStore } from "react";
import { getSiteState, onSiteState, setSiteState, INITIAL_SITE_STATE, type SiteState } from "./siteState";

/** [state, setState] for the shared site filter (see lib/stb/siteState.ts). */
export function useSiteState(): [SiteState, (patch: Partial<SiteState>) => void] {
  const s = useSyncExternalStore((cb) => onSiteState(cb), getSiteState, () => INITIAL_SITE_STATE);
  return [s, setSiteState];
}
