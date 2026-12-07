/* ============================================================================
   <SiteEffects ... /> : the shared page behaviour the old pages started at the
   bottom of their script (STB.initReveals ... STB.initPalette). Put it LAST in
   the page, after the content, so its effects run after the content's own.

     <SiteEffects all palette />                         team / why / getting-started
     <SiteEffects progress offline />                    privacy
     <SiteEffects progress offline palette extra={[{ kind: "section", label: "The form", href: "#join" }]} />

   Smooth scroll and the lite-mode frame watcher are on unless turned off.
   Everything is cleaned up on unmount (next/link navigation).
   palette: the Cmd/Ctrl+K palette with DEFAULT_PALETTE + `extra`.
   ============================================================================ */
import type { PaletteItem } from "@/lib/data/palette";
import SiteEffectsClient, { type SiteEffectsOptions } from "./SiteEffectsClient";
import CommandPalette from "./CommandPalette";

export type { SiteEffectsOptions };

export default function SiteEffects({ palette, extra, ...opts }: SiteEffectsOptions & { palette?: boolean; extra?: PaletteItem[] }) {
  return (
    <>
      <SiteEffectsClient {...opts} />
      {palette && <CommandPalette extra={extra} />}
    </>
  );
}
