"use client";

/** The hero's photo. A client component so that only the home page preloads
    it: Next also preloads a server component's images on pages that link here. */
export default function HeroPhoto() {
  return (
    <img
      className="hero-photo"
      src="/assets/gallery/hero.webp"
      width={1080}
      height={810}
      alt="Apples, milk cartons and bagged snacks piled inside a fridge"
      fetchPriority="high"
    />
  );
}
