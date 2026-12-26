import type { MetadataRoute } from "next";

export const dynamic = "force-static";

/* Every page search engines should list; add new public pages here
   (tools/check-export.mjs fails if one is missing). The portal (/members,
   /admin) stays out. */
const PAGES = [
  "/",
  "/fridges",
  "/tracking",
  "/why",
  "/log",
  "/team",
  "/roles",
  "/partners",
  "/machine-learning",
  "/work-with-us",
  "/getting-started",
  "/policy",
  "/privacy",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((path) => ({ url: "https://stocktheblock.com" + path }));
}
