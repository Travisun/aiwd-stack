import "server-only";
import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/db";

/**
 * IP 桶限流（PG 实现，docs/04 §3）：
 * - 桶 key = sha256(bucket|window|ip)，固定窗口原子自增（INSERT .. ON CONFLICT），跨窗口自动重置；
 * - 不存明文 IP（隐私 + 泄漏面收敛）；过期行 2% 概率惰性清理；
 * - IP 提取按 TRUST_PROXY 三态；安全前提：应用端口不对公网直连。
 */

export type TrustProxy = "direct" | "nginx" | "cloudflare";

export function clientIp(req: Request): string {
  const mode = (process.env.TRUST_PROXY ?? "direct") as TrustProxy;
  if (mode === "cloudflare") {
    return req.headers.get("cf-connecting-ip") ?? "unknown";
  }
  if (mode === "nginx") {
    return req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  }
  // direct：本地直跑，统一单桶（端口不对外，无伪造面）
  return "local";
}

export interface RateResult {
  allowed: boolean;
  remaining: number;
}

/** 固定窗口桶：窗口序号参与哈希，跨窗口自动重置 */
export async function rateLimit(bucket: string, req: Request, limit: number, windowSeconds: number): Promise<RateResult> {
  const ip = clientIp(req);
  const windowIndex = Math.floor(Date.now() / (windowSeconds * 1000));
  const key = createHash("sha256").update(bucket).update(`|${windowIndex}|`).update(ip).digest("hex");

  const result = await db.execute(sql`
    INSERT INTO rate_limit_buckets (key, count, window_start)
    VALUES (${key}, 1, now())
    ON CONFLICT (key) DO UPDATE SET count = rate_limit_buckets.count + 1
    RETURNING count
  `);
  const count = Number((result.rows[0] as { count: number } | undefined)?.count ?? 0);

  // 惰性清理：2% 概率删除过期桶，避免定时任务风暴
  if (Math.random() < 0.02) {
    db.execute(sql`
      DELETE FROM rate_limit_buckets WHERE window_start < now() - make_interval(secs => ${windowSeconds * 4})
    `).catch(() => {});
  }

  return { allowed: count <= limit, remaining: Math.max(0, limit - count) };
}
