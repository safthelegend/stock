/* Delivery photo gallery (site.js GALLERY, home page). Hand-picked photos;
   drop the image in public/assets/gallery/ and add a line. The gallery UI
   (initGallery / lightbox) is ported by the home page. */
export interface GalleryPhoto {
  src: string;
  caption?: string;
}

export const GALLERY: GalleryPhoto[] = [
  { src: "/assets/gallery/fridgeday1.jpeg" },
  { src: "/assets/gallery/stbgoodimage.jpg" },
  { src: "/assets/gallery/stbfridgeimage.jpg" },
  { src: "/assets/gallery/northmutualaid.JPG" },
  { src: "/assets/gallery/stb2.JPG" },
  { src: "/assets/gallery/stb3.JPG" },
  { src: "/assets/gallery/stb4.JPG" },
  { src: "/assets/gallery/stb5.JPG" },
];
