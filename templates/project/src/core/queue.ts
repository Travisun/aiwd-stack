import { PgBoss } from "pg-boss";

/**
 * pg-boss 队列门面（复用 DATABASE_URL，无独立 MQ 服务）。
 * JobPayloads interface 是全站队列作业类型的唯一定义 —— 新增作业先在这里加类型。
 * 铁律（承自生产事故）：
 * - pg-boss API options 禁止携带 undefined 值的键（attorney 断言会炸）；
 * - 新增 send/work 必须双向核对：send 的队列必须有对应 work 注册（孤儿队列禁止合入）；
 * - handler 失败必须 throw，让 pg-boss 按退避策略重投（吞错 = 重试失效）。
 */

/** 全站队列作业类型单源（新项目按需增改） */
export interface JobPayloads {
  /** 领域事件总线：sinks 按 type 分发（见 core/events.ts 类型与 core/sinks.ts 消费） */
  "domain.event": { type: string; payload: Record<string, unknown> };
}

/**
 * 完成态 job 保留时长（队列级）：默认 7 天过长，1 天足够排障查询且持续瘦身 job 表
 */
const QUEUE_JOB_DELETE_AFTER_SECONDS = 86_400;
const BOSS_RETRY_BACKOFF_MS = 10_000;

export type JobName = keyof JobPayloads;

export interface JobMeta {
  retryCount: number;
  retryLimit: number;
}

declare global {
  var __aiwdBoss: PgBoss | undefined;
}

let bossPromise: Promise<PgBoss> | null = null;
let bossFailedAt = 0;

function createBoss(): PgBoss {
  const boss = new PgBoss({
    connectionString: process.env.DATABASE_URL,
    // pg-boss 自管理其 schema 迁移（pgboss schema）
    max: 5,
    // LISTEN/NOTIFY 即时唤醒：job 落库即 pg_notify 唤醒 worker 取件，
    // 消除默认轮询的拾取延迟。
    useListenNotify: true,
  });
  boss.on("error", (err: Error) => console.error("[queue]", err));
  return boss;
}

export async function getBoss(): Promise<PgBoss> {
  const cached = globalThis.__aiwdBoss;
  if (cached) return cached;
  const pending = bossPromise;
  if (pending) return pending;
  // 失败退避：start 失败后清空缓存 promise，冷却期内快速失败避免重连风暴
  if (Date.now() - bossFailedAt < BOSS_RETRY_BACKOFF_MS) {
    throw new Error("[queue] pg-boss unavailable (recent start failure, backing off)");
  }
  const p = createBoss()
    .start()
    .then((b) => {
      globalThis.__aiwdBoss = b;
      return b;
    });
  bossPromise = p;
  // 预挂 catch：start 失败 → 清空缓存 promise 与 __aiwdBoss，记录冷却起点
  p.catch((err) => {
    console.error("[queue] pg-boss start failed, will retry after backoff:", err);
    bossPromise = null;
    globalThis.__aiwdBoss = undefined;
    bossFailedAt = Date.now();
  });
  return p;
}

interface SendOptions {
  startAfterSeconds?: number;
  retryLimit?: number;
  retryDelay?: number;
  /** 同 key 排队中的 job 存在时新投递被丢弃（风暴收敛） */
  singletonKey?: string;
  /** active 态过期秒数（长任务显式放宽防误判重投双跑） */
  expireInSeconds?: number;
  /** 任务优先级（数值越高越先被 worker 拾取） */
  priority?: number;
}

export const queue = {
  async send<K extends JobName>(
    name: K,
    data: JobPayloads[K],
    opts?: SendOptions,
  ): Promise<string | null> {
    const boss = await getBoss();
    // options 按需构造（可选键不得携带 undefined —— 队列纪律）
    const sendOpts: {
      retryLimit: number;
      retryDelay: number;
      retryBackoff: true;
      startAfter?: number;
      singletonKey?: string;
      expireInSeconds?: number;
      priority?: number;
    } = {
      retryLimit: opts?.retryLimit ?? 2,
      retryDelay: opts?.retryDelay ?? 15,
      retryBackoff: true,
      ...(opts?.priority !== undefined ? { priority: opts.priority } : {}),
    };
    if (opts?.startAfterSeconds !== undefined) sendOpts.startAfter = opts.startAfterSeconds;
    if (opts?.singletonKey !== undefined) sendOpts.singletonKey = opts.singletonKey;
    if (opts?.expireInSeconds !== undefined) sendOpts.expireInSeconds = opts.expireInSeconds;
    return boss.send(name, data as object, sendOpts);
  },

  /**
   * Register a worker (idempotent per process)。返回 worker id（offWork 精准停工用）。
   * notify: true 开启队列级 LISTEN/NOTIFY 即时唤醒（须实例级 useListenNotify）。
   */
  async work<K extends JobName>(
    name: K,
    handler: (data: JobPayloads[K], meta?: JobMeta) => Promise<void>,
    opts?: { notify?: boolean; expireInSeconds?: number },
  ): Promise<string> {
    const boss = await getBoss();
    await boss.createQueue(name, {
      policy: "standard",
      // completed job 1 天后由维护周期删除（默认 7 天 = job 表无谓膨胀）
      deleteAfterSeconds: QUEUE_JOB_DELETE_AFTER_SECONDS,
      ...(opts?.expireInSeconds !== undefined ? { expireInSeconds: opts.expireInSeconds } : {}),
    });
    if (opts?.notify) {
      await boss.updateQueue(name, { notify: true });
    }
    if (opts?.expireInSeconds !== undefined) {
      await boss.updateQueue(name, { expireInSeconds: opts.expireInSeconds });
    }
    // includeMetadata 必须：v12 不带此标志的 job 只含最小列（无 retryLimit），
    // handler 的「最终尝试」判定会退化成首错即永久失败 —— 重试策略整条失效
    const workerId = await boss.work(
      name,
      { batchSize: 1, includeMetadata: true },
      async (jobs: unknown) => {
        const list = (Array.isArray(jobs) ? jobs : [jobs]) as {
          id: string;
          data: unknown;
          retryCount?: number;
          retryLimit?: number;
        }[];
        for (const job of list) {
          try {
            await handler(job.data as JobPayloads[K], {
              retryCount: job.retryCount ?? 0,
              retryLimit: job.retryLimit ?? 0,
            });
          } catch (err) {
            // 必须 rethrow：吞掉错误会让 pg-boss 视为成功 → 失败即丢，重试策略失效
            console.error(`[queue:${name}] job ${job.id} failed:`, err);
            throw err;
          }
        }
      },
    );
    return workerId;
  },
};
