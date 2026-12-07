import type { MetadataRoute } from "next";
import { config } from "@/core/config";

/** robots 单源：/api/ 禁止，其余允许（docs/07 §1）。 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/"],
      },
    ],
    sitemap: `${config.appUrl}/sitemap.xml`,
  };
}
