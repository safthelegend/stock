import type { MetadataRoute } from "next";

export const dynamic = "force-static";

/* /members and /admin are not blocked here: they carry a noindex tag, which a
   crawler can only see if it may open the page. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: "https://stocktheblock.com/sitemap.xml",
  };
}
