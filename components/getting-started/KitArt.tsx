import { KIT_ART, type KitArtKey } from "@/lib/data/kitArt";

/* One of the Getting Started drawings (server-safe). */

export default function KitArt({ name }: { name: KitArtKey }) {
  const { viewBox, inner } = KIT_ART[name];
  return (
    <svg
      viewBox={viewBox}
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: inner }}
    />
  );
}
