import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 不对外泄露框架指纹（X-Powered-By: Next.js）
  poweredByHeader: false,
  // 允许并行实例隔离构建目录（本地多实例调试用；生产不设置走 .next）
  distDir: process.env.NEXT_DIST_DIR || ".next",
  serverExternalPackages: [
    // Node 生态重依赖保持外部化，不打进 server bundle
    "pg",
    "pg-boss",
  ],
  async headers() {
    // 静态安全头统一下发；"/(.*)" 覆盖页面、/api route handlers 与静态资源，无死角。
    const isProd = process.env.NODE_ENV === "production";
    const securityHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=()",
      },
    ];
    // HSTS 仅在「生产 + APP_URL 为 https」时下发：本地 http 联调或误配
    // 不会把浏览器锁进 https 一年。
    if (isProd && (process.env.APP_URL ?? "").startsWith("https://")) {
      securityHeaders.push({
        key: "Strict-Transport-Security",
        value: "max-age=31536000; includeSubDomains",
      });
    }
    const rules: { source: string; headers: { key: string; value: string }[] }[] = [
      { source: "/(.*)", headers: securityHeaders },
      // API 一律禁缓存（轮询/统计/提交必须实时；/api/health 由探针自证）
      {
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "no-store, must-revalidate" }],
      },
    ];
    // dev 静态资源禁止入盘缓存：dev chunk URL 跨代际稳定而内容会随重编译变化，
    // 必须 no-store 才能切断跨重启复用旧字节。
    if (process.env.NODE_ENV !== "production") {
      rules.push({
        source: "/_next/static/:path*",
        headers: [{ key: "Cache-Control", value: "no-store, must-revalidate" }],
      });
    }
    return rules;
  },
};

export default nextConfig;
