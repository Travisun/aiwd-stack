import type { MetadataRoute } from "next";
import { config } from "@/core/config";

/** sitemap：静态页在此登记；动态内容走分片 sitemap（sitemap-builder 模式，docs/07）。 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: config.appUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
  ];
}
