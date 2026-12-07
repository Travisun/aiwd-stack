import "server-only";
import { config } from "./config";
import { queue } from "./queue";
import { handleDomainEvent } from "./sinks";
import type { DomainEventType } from "./events";

/**
 * worker 注册中心（每进程一次，由 instrumentation.ts 引导调用 startWorkers）。
 * 队列纪律：send/work 双向核对 —— 每个队列在此必须有 work 注册（孤儿队列禁止合入）。
 */

declare global {
  var __aiwdWorkersStarted: boolean | undefined;
}

export async function startWorkers(): Promise<void> {
  if (globalThis.__aiwdWorkersStarted) return;
  globalThis.__aiwdWorkersStarted = true;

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
