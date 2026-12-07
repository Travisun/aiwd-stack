import "server-only";
import { config } from "./config";
import { queue } from "./queue";
import { handleDomainEvent } from "./sinks";
import type { DomainEventType } from "./events";

/**
 * worker 注册中心（每进程一次，由 instrumentation.ts 引导调用 startWorkers）。
 * 队列纪律：send/work 双向核对 —— 每个队列在此必须有 work 注册（孤儿队列禁止合入）。
 *
 * 引导降级纪律：DB/队列不可用（连接失败、env 缺失）时**禁止硬崩进程**——
 * 记录失败并延迟重试，HTTP 面继续服务（health 探针负责如实上报 degraded）。
 * 吞掉启动错误 ≠ 吞错：失败已留痕且有重试，health 检查会暴露依赖状态。
 */

declare global {
  var __aiwdWorkersStarted: boolean | undefined;
}

const WORKER_BOOT_RETRY_MS = 10_000;

async function registerWorkers(): Promise<void> {
  const concurrency = config.queueConcurrency;
  for (let i = 0; i < concurrency; i++) {
    await queue.work(
      "domain.event",
      async (data) => {
        await handleDomainEvent({
          type: data.type as DomainEventType,
          payload: data.payload,
        });
      },
      { notify: true, expireInSeconds: 60 },
    );
  }
  console.log(`[workers] started (${concurrency} consumer instances, domain.event)`);
}

export async function startWorkers(): Promise<void> {
  if (globalThis.__aiwdWorkersStarted) return;
  globalThis.__aiwdWorkersStarted = true;

  registerWorkers().catch((err) => {
    console.error("[workers] boot failed, will retry in", WORKER_BOOT_RETRY_MS, "ms:", err);
    // 进程不退出：延迟重试直至依赖恢复（DB 容器慢启动 / env 延迟注入场景）
    const retry = (): void => {
      registerWorkers()
        .then(() => console.log("[workers] retry succeeded"))
        .catch((retryErr) => {
          console.error("[workers] retry failed:", retryErr);
          setTimeout(retry, WORKER_BOOT_RETRY_MS);
        });
    };
    setTimeout(retry, WORKER_BOOT_RETRY_MS);
  });
}
