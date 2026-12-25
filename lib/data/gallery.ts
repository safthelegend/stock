/* Delivery photo gallery (site.js GALLERY, home page). Hand-picked photos;
   drop the image in public/assets/gallery/ and add a line. The gallery UI
   (initGallery / lightbox) is ported by the home page. */
export interface GalleryPhoto {
  /** full size, opened when the photo is clicked */
  src: string;
  /** the smaller copy the carousel shows; without one it uses src */
  small?: string;
  caption?: string;
}

export const GALLERY: GalleryPhoto[] = [
  { src: "/assets/gallery/fridgeday1.jpeg", small: "/assets/gallery/small/fridgeday1.webp" },
  { src: "/assets/gallery/stbgoodimage.jpg", small: "/assets/gallery/small/stbgoodimage.webp" },
  { src: "/assets/gallery/stbfridgeimage.jpg", small: "/assets/gallery/small/stbfridgeimage.webp" },
  { src: "/assets/gallery/northmutualaid.JPG", small: "/assets/gallery/small/northmutualaid.webp" },
  { src: "/assets/gallery/stb2.JPG", small: "/assets/gallery/small/stb2.webp" },
  { src: "/assets/gallery/stb3.JPG", small: "/assets/gallery/small/stb3.webp" },
  { src: "/assets/gallery/stb4.JPG", small: "/assets/gallery/small/stb4.webp" },
  { src: "/assets/gallery/stb5.JPG", small: "/assets/gallery/small/stb5.webp" },
];
