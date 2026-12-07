import "server-only";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { items } from "@/db/schema";
import type { ItemDto } from "@/lib/models/example";

/**
 * 取数单源（API 与 RSC 页面共用）：
 * - import "server-only"（禁止进浏览器 bundle）；
 * - 显式 columns 白名单；Date 统一 toISOString；
 * - 禁止把 db 行对象直接透传到 UI。
 */

function toItemDto(row: typeof items.$inferSelect): ItemDto {
  return {
    publicId: row.publicId,
    status: row.status as ItemDto["status"],
    progress: row.progress,
    currentStage: row.currentStage,
    result: row.result ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getItemByPublicId(publicId: string): Promise<ItemDto | null> {
  const rows = await db
    .select()
    .from(items)
    .where(eq(items.publicId, publicId))
    .limit(1);
  return rows[0] ? toItemDto(rows[0]) : null;
}

export async function getRecentItems(limit = 12): Promise<Pick<ItemDto, "publicId" | "status" | "createdAt">[]> {
  const rows = await db
    .select({ publicId: items.publicId, status: items.status, createdAt: items.createdAt })
    .from(items)
    .orderBy(desc(items.createdAt))
    .limit(Math.min(limit, 50));
  return rows.map((r) => ({ publicId: r.publicId, status: r.status as ItemDto["status"], createdAt: r.createdAt.toISOString() }));
}
