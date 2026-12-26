"use client";

import { initOffline, renderUnits } from "@/lib/stb/effects";
import { watchFrames } from "@/lib/stb/motion";
import { useEffect } from "react";

export interface SiteEffectsOptions {
  /** fill [data-degf] (renderUnits) */
  units?: boolean;
  /** offline banner + service worker (initOffline) */
  offline?: boolean;
}

export default function SiteEffectsClient({ units, offline }: SiteEffectsOptions) {
  useEffect(() => {
    if (units) renderUnits();
    watchFrames(); // global, once per page load; not stopped on unmount
    return offline ? initOffline() : undefined;
  }, [units, offline]);
  return null;
}
