import type { MetadataRoute } from "next";
import { config } from "@/core/config";

/**
 * sitemap：静态页在此登记；动态内容走分片 sitemap（sitemap-builder 模式，docs/07）。
 *
 * force-dynamic 必须保留（docs/08 §4）：元路由默认会被 Next 在构建期预渲染，
 * 把构建机的 env / DB 数据固化进产物 —— 本地构建 + rsync 发版模式下，
 * 线上 sitemap 会全量变成 localhost（2026-12-07 事故级教训）。
 */
export const dynamic = "force-dynamic";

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
