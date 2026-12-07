import "server-only";
import type { DomainEventType } from "./events";

/**
 * 领域事件 sinks（domain.event 队列消费侧）：
 * 每个事件类型一个幂等消费函数。新增事件必须在此登记分支（exhaustive switch 守卫漏接）。
 * 幂等手段示例：内容哈希去重 / 幂等表 / 终态守卫。
 * 其余未挂载副作用的类型走结构化日志留痕，供未来 sink 挂载。
 */

export async function handleDomainEvent(event: { type: DomainEventType; payload: Record<string, unknown> }): Promise<void> {
  switch (event.type) {
    case "item.completed":
    case "item.failed":
    case "item.queued":
    case "item.started":
      // 结构化留痕（挂载点：webhook/统计/告警/搜索推送等，按需加分支）
      console.log(`[sink:event] ${event.type}`, JSON.stringify(event.payload));
      break;
    default: {
      const exhaustive: never = event.type;
      console.warn(`[sink:event] unknown event type: ${String(exhaustive)}`);
    }
  }
}
