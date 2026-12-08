import type { PaletteItem } from "@/lib/data/palette";
import CommandPalette from "./CommandPalette";
import SiteEffectsClient, { type SiteEffectsOptions } from "./SiteEffectsClient";

export type { SiteEffectsOptions };

export default function SiteEffects({
  palette,
  extra,
  ...opts
}: SiteEffectsOptions & { palette?: boolean; extra?: PaletteItem[] }) {
  return (
    <>
      <SiteEffectsClient {...opts} />
      {palette && <CommandPalette extra={extra} />}
    </>
  );
}
