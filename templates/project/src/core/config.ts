/**
 * 配置单源（core/config.ts）：
 * env 只承载基础设施连接与边界数值；运行时可调业务参数一律走这里的代码常量。
 * 魔法值禁止散落业务代码 —— AGENTS.md 红线 5。
 */

function intFromEnv(key: string, fallback: number): number {
  const raw = process.env[key];
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export const config = {
  /** 站点对外地址（metadata/sitemap base） */
  appUrl: (process.env.APP_URL ?? `http://localhost:${process.env.PORT ?? 3000}`).replace(/\/$/, ""),
  isProd: process.env.NODE_ENV === "production",

  /** pg-boss 并发消费实例数（每进程） */
  queueConcurrency: intFromEnv("QUEUE_CONCURRENCY", 3),

  /** 限流边界（IP 桶） */
  rate: {
    hourlyLimit: intFromEnv("RATE_HOURLY_LIMIT", 20),
    dailyLimit: intFromEnv("RATE_DAILY_LIMIT", 50),
  },
} as const;

export type AppConfig = typeof config;
