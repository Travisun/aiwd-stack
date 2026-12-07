import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { z } from "zod";
import { db } from "@/db";
import { items } from "@/db/schema";
import { AppError } from "@/core/errors";
import { queue } from "@/core/queue";
import { withApi, ok, parseWith, jsonBody } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { config } from "@/core/config";

/**
 * 示例提交端点（异步任务型产品的提交链路模板）：
 * withApi 同源 → zod → IP 限流 → 插入行(queued) → queue.send → ok({publicId, cached})。
 * 生产任务：把 queue.send 换成本域队列名，并保证 core/workers.ts 有对应 work 注册。
 * 去重窗口/SSRF 预检按领域需求加（见 docs/04 §3）。
 */

const submitSchema = z.object({
  url: z.string().min(4).max(2048),
});

export const POST = withApi(async (req: NextRequest) => {
  // 校验即消费：parseWith 通过即视为合法输入（示例端点未展开使用字段）
  parseWith(submitSchema, await jsonBody(req));

  const hourly = await rateLimit("submit:hourly", req, config.rate.hourlyLimit, 3600);
  if (!hourly.allowed) throw new AppError("Rate limited", 429, "rate_limited");
  const daily = await rateLimit("submit:daily", req, config.rate.dailyLimit, 86_400);
  if (!daily.allowed) throw new AppError("Daily rate limited", 429, "rate_limited");

  const id = nanoid();
  const publicId = nanoid(12);
  await db.insert(items).values({ id, publicId, status: "queued" });

  // send 失败回滚插入行（孤儿行防挂起）；实际作业类型见 core/queue.ts JobPayloads
  try {
    await queue.send("domain.event", { type: "item.started", payload: { publicId } });
  } catch (err) {
    await db.delete(items).where(eq(items.publicId, publicId));
    throw err;
  }

  return ok({ publicId, cached: false }, 201);
});
