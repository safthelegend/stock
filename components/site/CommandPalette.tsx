import { DEFAULT_PALETTE, type PaletteItem } from "@/lib/data/palette";
import { isReactRoute } from "@/lib/routes";
import CommandPaletteClient, { type ResolvedPaletteItem } from "./CommandPaletteClient";

/* Server wrapper: combines default and page-specific command palette entries.
   Internal pages use Next navigation; non-page destinations use full loads. */

export function resolvePalette(items: PaletteItem[]): ResolvedPaletteItem[] {
  return items.map((it) =>
    it.href && it.href.startsWith("/") ? { ...it, hard: !isReactRoute(it.href) } : it,
  );
}

export default function CommandPalette({
  extra = [],
  replace,
}: {
  extra?: PaletteItem[];
  replace?: PaletteItem[];
}) {
  return <CommandPaletteClient items={resolvePalette(replace || [...DEFAULT_PALETTE, ...extra])} />;
}
