# 03 · 队列化 · 事件化 · Hook 化（queue-events）

> 加任务 / 加事件 / 加扩展点前必读。核心模块：`core/queue.ts` · `core/events.ts` · `core/sinks.ts`。

## 1. 队列化（长任务纪律）

选型默认 pg-boss（复用 `DATABASE_URL`，无独立 MQ）。铁律全部来自生产事故：

1. **`JobPayloads` 是作业类型唯一定义**（core/queue.ts）。新增作业先在这里加类型。
2. **send/work 双向核对**：`queue.send` 的队列必须有对应 `queue.work` 注册——孤儿队列禁止合入。
3. **options 禁止携带 undefined 值的键**（pg-boss 断言会炸）：可选键按需构造（模板 queue.ts 已封装）。
4. **handler 失败必须 throw**：吞错 = pg-boss 视为成功 = 重试策略失效。
5. **长任务显式 `expireInSeconds`**：按最坏路径估算 + 余量；过期误判会重投双跑。
6. **幂等守卫**：worker 对已完成终态的任务直接跳过（重投防双跑）。
7. **LISTEN/NOTIFY 即时唤醒**（`useListenNotify: true`）：消除默认轮询拾取延迟。
8. **失败退避**：start 失败进入冷却期（如 10s）快速失败，防重连风暴。
9. **`includeMetadata: true`**：不带此标志的 job 无 retryLimit，handler 的「最终尝试」判定会退化。
10. **优先级分道**：用户交互任务与系统批量任务分队列或用 priority 区分，批量不得挤占交互。
11. **进度语义**：长任务必须有 `progress`（0-100）与 `currentStage` 字段，前台可观测。

## 2. 事件化（领域事件总线）

所有领域状态变迁统一发布到 `domain.event` 队列，sinks 按 type 订阅消费：

- **事件 = 已发生的事实**：过去式命名（`scan.completed`），不含祈使语义。
- **发布失败不阻断主流程**：fire-and-forget + console 留痕（emitEvent 已封装 try/catch）。
- **负载只带事实数据**（id/分数/哈希），不含行为逻辑。
- **消费侧幂等**：重复投递不产生副作用——推送类 sink 以内容哈希去重；有状态副作用的 sink 用幂等表。
- **失败自愈**：低频周期巡检（如 10 分钟）重试 failed 记录，常态零开销。
- **exhaustive switch**：未知事件类型 `never` 断言 + 告警日志，防止新增事件漏接。

## 3. Hook 化（扩展点模式）

行为扩展一律通过「注册表 + 事件订阅」，不修改核心逻辑：

| 模式 | 位置 | 示例 |
|---|---|---|
| 检查项注册表 | `lib/scoring/` | 新增检查 = 注册表加一项 + 词典键 + 测试守卫 + 文档同步（一个提交内完成） |
| 领域事件订阅 | `core/sinks.ts` | 新增副作用 = 加一个 sink 分支（幂等） |
| 词典注册表 | `lib/i18n/` | 新增文案 = en.ts 加键（类型事实源）→ 其余语言补齐 |
| 队列名单源 | `core/queue.ts` `SCAN_QUEUES` | 新增队列 = 名单源加名 + 注册 worker |

**Hook 化的验收标准**：新增一个同类扩展点，不需要改动任何「核心流程」文件；若需要，说明抽象错了，回炉。

## 4. 版本化资产

带行为的规则集（评分引擎 / 风控规则 / 权重表）必须有版本号常量（如 `SCORING_ENGINE_VERSION`）。任何 evaluate/权重/阈值/聚合改动必须递增版本——历史数据按版本渲染，新旧结果可比且可解释。
