import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate as drizzleMigrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

/**
 * 迁移执行器（pnpm db:migrate）：
 * - journal when 禁止手改（drizzle-kit 生成）；
 * - 生产由 compose migrate one-shot 容器执行，本地手动跑；
 * - 迁移文件合入 main 后禁止修改，只能新增。
 */

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");
  const pool = new Pool({ connectionString: url, max: 1 });
  try {
    const db = drizzle(pool);
    await drizzleMigrate(db, { migrationsFolder: "./drizzle" });
    console.log("[migrate] done");
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("[migrate] failed:", err);
  process.exit(1);
});
