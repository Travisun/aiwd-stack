import { z } from "zod";

/**
 * DTO 单源（z.looseObject 建模 UI 消费字段：边界强校验、未知字段保留 —— JSONB 演进安全）。
 * API 与 RSC 页面共用同一 models；客户端安全，禁止 import node:* / db。
 */

export const ItemDtoSchema = z.looseObject({
  publicId: z.string(),
  status: z.enum(["queued", "running", "completed", "failed"]),
  progress: z.number().int().min(0).max(100),
  currentStage: z.string(),
  result: z.unknown().nullable(),
  createdAt: z.string(), // ISO 字符串（绝不出 Date）
  updatedAt: z.string(),
});
export type ItemDto = z.infer<typeof ItemDtoSchema>;

export const ItemListResponseSchema = z.looseObject({
  items: z.array(ItemDtoSchema.pick({ publicId: true, status: true, createdAt: true })),
});
export type ItemListResponse = z.infer<typeof ItemListResponseSchema>;

export const ItemSubmitResponseSchema = z.looseObject({
  publicId: z.string(),
  cached: z.boolean(),
});
export type ItemSubmitResponse = z.infer<typeof ItemSubmitResponseSchema>;
