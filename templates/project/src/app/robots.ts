import type { MetadataRoute } from "next";
import { config } from "@/core/config";

/**
 * robots 单源：/api/ 禁止，其余允许（docs/07 §1）。
 *
 * force-dynamic 必须保留（docs/08 §4）：Sitemap 行来自运行时 env 的
 * config.appUrl —— 构建期预渲染会把构建机的 localhost 固化进产物。
 */
export const dynamic = "force-dynamic";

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
