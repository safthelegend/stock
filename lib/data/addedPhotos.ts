/* Photos for deliveries that were saved without one. The portal can only take
   a photo while a delivery is being logged, so a late one goes here: the
   delivery's publicLog id, then the file in public/. Food only, no people. */
const ADDED_PHOTOS: Record<string, string> = {
  // Benjamin N. Cardozo to Essex Market, 23 lbs, December 23, 2026
  "3gXghp7hfnAARnvt07EI": "/assets/deliveries/cardozo-2026-12-23.jpg",
};

export const addedPhoto = (id: string): string | null =>
  Object.hasOwn(ADDED_PHOTOS, id) ? ADDED_PHOTOS[id] : null;
