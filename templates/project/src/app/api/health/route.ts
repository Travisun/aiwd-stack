import { NextRequest } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { withApi, ok } from "@/lib/http";

/**
 * 健康探针：DB 不通 → 503 degraded。部署脚本以此为门（deploy-remote.sh / compose healthcheck）。
 */
export const GET = withApi(async (_req: NextRequest) => {
  let dbOk = false;
  try {
    await db.execute(sql`select 1`);
    dbOk = true;
  } catch (err) {
    console.error("[health] db check failed:", err);
  }
  if (!dbOk) {
    return ok({ status: "degraded", checks: { db: "fail" }, time: new Date().toISOString() }, 503);
  }
  return ok({ status: "ok", checks: { db: "ok" }, time: new Date().toISOString() });
});
