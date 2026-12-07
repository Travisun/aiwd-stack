import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

/**
 * PG 连接池三防线（AIWD Stack 标准）：
 * 1. 上限：PGPOOL_MAX（进程数 × (pool + queue 并发) < PG max_connections）
 * 2. 超时：取连接 / 慢查询 / 挂起事务三道服务端超时，防「服务器空闲但请求悬挂」
 * 3. 回环绑定：应用端口只绑 127.0.0.1（compose 语义），DB 端口不出宿主机
 */

declare global {
  var __aiwdPool: Pool | undefined;
}

function createPool(): Pool {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: Number(process.env.PGPOOL_MAX ?? 10),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 8_000,
    // 连接保活与复用：空闲连接定期探测防中间设备静默断开；maxUses 周期性换新连接
    keepAlive: true,
    maxUses: 7_500,
    application_name: "app",
    // 服务端超时三防线：失控慢查询主动终止归还池；忘提交的事务超时终止防泄漏
    statement_timeout: Number(process.env.PG_STATEMENT_TIMEOUT ?? 15_000),
    idle_in_transaction_session_timeout: Number(process.env.PG_IDLE_TX_TIMEOUT ?? 10_000),
  });
  pool.on("error", (err) => console.error("[db] pool error:", err));
  return pool;
}

const pool = globalThis.__aiwdPool ?? (globalThis.__aiwdPool = createPool());

export const db = drizzle(pool, { schema });
export { pool, schema };
export type Db = typeof db;
