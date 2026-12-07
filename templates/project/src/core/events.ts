import { queue } from "./queue";

/**
 * 领域事件总线（pg-boss 承载 —— 持久化、可重试、进程重启不丢）：
 * 所有领域状态变迁统一发布到 domain.event 队列，sinks 按 type 订阅消费。
 * 发布纪律：
 * - 事件 = 已发生的事实（过去式命名），发布失败不得阻断主流程（fire-and-forget + 留痕）；
 * - 事件负载只带事实数据（id/状态/哈希），不含行为逻辑；
 * - 消费侧幂等（重复投递不产生副作用）。
 * 新项目按领域增改 DomainEventType；新增事件必须同步 core/sinks.ts 分发（exhaustive switch）。
 */

export type DomainEventType =
  | "item.queued"
  | "item.started"
  | "item.completed"
  | "item.failed";

export interface DomainEvent {
  type: DomainEventType;
  payload: Record<string, unknown>;
}

/** 发布领域事件（内部封装 queue.send；调用方无需感知队列细节） */
export async function emitEvent(type: DomainEventType, payload: Record<string, unknown> = {}): Promise<void> {
  try {
    await queue.send("domain.event", { type, payload }, { expireInSeconds: 300 });
  } catch (err) {
    // 事件发布失败不阻断主流程，仅留痕
    console.error(`[events] emit ${type} failed:`, err);
  }
}
