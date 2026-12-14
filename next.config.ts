import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

/* URLs are clean routes (/team, /log, /). Old links (team.html, index.html,
   from the legacy pages, the old service worker or elsewhere) keep working:

   - next build: a static export to out/. Route /team is written as
     out/team.html, so on GitHub Pages both /team and /team.html serve it.
   - next dev:   no export; /team.html redirects to /team (and /index.html
     to /), so old links work locally too.

   PageSetup owns each page's styles and preserves their original order. */
export default function config(phase: string): NextConfig {
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    return {
      async redirects() {
        return [
          { source: "/index.html", destination: "/", permanent: false },
          { source: "/:page([a-z0-9-]+)\\.html", destination: "/:page", permanent: false },
        ];
      },
    };
  }
  return { output: "export" };
}
