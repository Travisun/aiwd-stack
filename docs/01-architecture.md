# 01 · 分层架构（architecture）

> 任何代码改动前必读。分层单向依赖：`app → lib → core → db`。

## 1. 分层宪法

```
app/      路由层（薄壳：只做参数解析与编排，不含业务逻辑）
  ↓
lib/      领域层（业务逻辑、纯函数资产、取数单源、i18n、fetcher）
  ↓
core/     框架层（config / errors / queue / events / workers —— 不依赖 lib/app；惰性 import 除外）
  ↓
db/       数据层（schema 单源 / 连接池 / 迁移）
```

**铁律：**

1. 依赖只能向下，禁止反向。`core` 不 import `lib`/`app`（惰性 import 解决启动顺序时除外，必须注释说明）。
2. 相同逻辑出现 ≥2 处必须收拢为共享模块，禁止第三份拷贝。
3. 魔法值一律提取常量：业务参数进 `src/core/config.ts`（代码常量单源），env 只承载基础设施连接与边界数值。
4. 跨层 DTO 一律显式类型，禁止把数据库行对象直接透传到 UI（Date 必须序列化为 ISO 字符串）。

## 2. 目录宪法（模板骨架）

```
src/
├── instrumentation.ts     # 进程引导：NEXT_RUNTIME 守卫 → startWorkers（每进程一次）
├── app/                   # 路由层
│   ├── (site)/page.tsx    # 页面（RSC 直查 lib/queries）
│   └── api/               # route handlers（withApi 包装，见 docs/04）
├── core/
│   ├── config.ts          # env + 代码常量配置单源
│   ├── errors.ts          # AppError + toErrorResponse（{error, code} 契约）
│   ├── queue.ts           # 队列门面（JobPayloads 唯一定义 + send/work）
│   ├── events.ts          # 领域事件类型 + emitEvent
│   ├── sinks.ts           # 事件消费侧（幂等）
│   └── workers.ts         # worker 注册（startWorkers 入口）
├── db/
│   ├── schema.ts          # 全部表定义单源（列注释写业务语义与设计动机）
│   ├── index.ts           # 连接池（三防线：上限/超时/复用）
│   └── migrate.ts         # 迁移执行器
├── lib/
│   ├── http.ts            # withApi / ok / parseWith（zod 422 出口）
│   ├── rate-limit.ts      # IP 桶限流（PG 实现，sha256 key，无明文 IP）
│   ├── client/api.ts      # 唯一浏览器 fetch 传输层（ESLint 守卫）
│   ├── query/             # provider / queryKeys 工厂 / apiQueryOptions
│   ├── models/            # zod DTO 单源（z.looseObject：强校验 + 未知字段保留）
│   ├── i18n/              # 词典注册表（en = 类型事实源）+ provider
│   └── <domain>/          # 领域模块：types(客户端安全) / 纯函数资产 / queries(server-only)
└── components/
    ├── ui/                # shadcn 风格原语
    ├── shell/             # header / footer / theme-toggle / locale-toggle
    └── <feature>/         # 功能组件
```

## 3. 模块边界机制（不靠自觉）

| 边界 | 守护机制 |
|---|---|
| 浏览器代码不得 import `node:*` / db | 客户端安全模块（`types.ts`）冻结为纯类型+常量；Turbopack/SWC 会在打包期报错 |
| 服务端取数不泄漏到客户端 | queries 文件顶部 `import "server-only"` |
| 组件禁止裸 fetch | ESLint `no-restricted-globals` 守卫（见模板 eslint.config.mjs） |
| 分层依赖方向 | code review + 「影响面枚举」前置（AGENTS.md 红线 1） |

## 4. 多抽象架构（易维护的关键）

同一业务在四层各有一个抽象，各回答一个问题：

| 抽象 | 位置 | 回答的问题 |
|---|---|---|
| 表结构 | `db/schema.ts` | 数据怎么存 |
| 领域类型 | `lib/<domain>/types.ts` | 业务上是什么（客户端安全） |
| DTO | `lib/models/*.ts`（zod） | 出入参长什么样、边界怎么校验 |
| 事件负载 | `core/events.ts` | 状态变迁广播什么 |

**禁止跨层借用抽象**（如把 DB 行当 DTO 用）。改抽象时四层逐一核对，这就是「影响面枚举」的固定清单。

## 5. 核心数据流模式（以异步任务型产品为例）

```
用户提交
  → POST /api/xxx（withApi 同源 → zod → IP 限流 → 去重窗口 → SSRF 预检
     → 插入行(queued) → queue.send）
  → 前台跳转详情页，轮询 GET（终态停止）
worker（每进程 N 个消费实例，LISTEN/NOTIFY 即时唤醒）
  → pipeline 各阶段推进 progress/currentStage
  → 单事务持久化结果
  → 失败 throw → 指数退避重试 → 最终失败落盘 status=failed
  → 全程 emitEvent 广播领域事件（sinks 幂等消费）
```

新项目照此模式替换领域词汇即可；同步型产品可删去队列层，但「契约—限流—去重—幂等」链路保留。
