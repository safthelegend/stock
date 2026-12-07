/* One of the Getting Started drawings (server-safe). patternId keeps the
   partner site's awning pattern id unique when it is drawn twice. */
import { KIT_ART, type KitArtKey } from "@/lib/data/kitArt";

export default function KitArt({ name, patternId }: { name: KitArtKey; patternId: string }) {
  const { viewBox, inner } = KIT_ART[name];
  return <svg viewBox={viewBox} aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: inner.replace(/__PAT__/g, patternId) }} />;
}
