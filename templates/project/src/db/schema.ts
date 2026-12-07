import {
  pgTable,
  text,
  timestamp,
  integer,
  jsonb,
} from "drizzle-orm/pg-core";

/**
 * 全部表定义单源（AIWD Stack 纪律）：
 * - 每列注释写业务语义 + 设计动机；
 * - 破坏性变更两段式（加新列双写 → 切读 → 删旧列）；
 * - 枚举值用 TS 联合类型或 pg enum 单源，禁止魔法字符串散落。
 * 下表为骨架示例（异步任务型产品的最小形态），按领域增改。
 */

export const items = pgTable("items", {
  /** 主键 */
  id: text("id").primaryKey(),
  /** 对外公开标识（不可枚举，URL 用；nanoid 生成） */
  publicId: text("public_id").notNull().unique(),
  /** 生命周期：queued | running | completed | failed */
  status: text("status").notNull().default("queued"),
  /** 进度 0-100（前台轮询展示） */
  progress: integer("progress").notNull().default(0),
  /** 当前阶段（STAGES 常量单源，见 lib/<domain>/types.ts） */
  currentStage: text("current_stage").notNull().default("init"),
  /** 失败原因（仅 failed 态可读） */
  error: text("error"),
  /** 结果载荷（z.looseObject 演进安全：未知字段保留） */
  result: jsonb("result"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** 状态联合类型单源（与 schema 列注释同步） */
export const ITEM_STATUSES = ["queued", "running", "completed", "failed"] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];

/** 限流桶（lib/rate-limit.ts）：key=sha256(bucket|window|ip)，不存明文 IP */
export const rateLimitBuckets = pgTable("rate_limit_buckets", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
});
