import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/**
 * The landing page is the only thing worth indexing. Everything behind it is one person's
 * board, held in their own browser — there is nothing there for a crawler to read.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/board",
        "/checkin",
        "/commitments",
        "/balance",
        "/review",
        "/settings",
        "/setup",
        "/session",
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
