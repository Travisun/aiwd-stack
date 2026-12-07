# 架构（architecture）

> 改任何代码前必读。分层单向依赖：`app → lib → core → db`。

## 1. 技术栈

Next.js（App Router）· React 19 · TypeScript strict · pnpm ·
PostgreSQL 16 + Drizzle ORM · pg-boss 队列（复用 DATABASE_URL，无独立 MQ）·
Tailwind CSS v4 + shadcn 风格组件 · TanStack Query + Zod · vitest。

## 2. 分层与目录

〔首周定制时把实际目录结构写进来；骨架说明见 AIWD Stack docs/01-architecture.md〕

```
src/
├── instrumentation.ts   # 进程引导：NEXT_RUNTIME 守卫 → startWorkers（每进程一次）
├── app/                 # 路由层（薄壳）
│   ├── page.tsx
│   └── api/             # items (POST/GET) · items/[publicId] · health
├── core/                # 框架层（config/errors/queue/events/sinks/workers）
├── db/                  # schema.ts（集中单源）/ index.ts（池三防线）/ migrate.ts
├── lib/
│   ├── http.ts          # withApi / ok / parseWith
│   ├── rate-limit.ts    # IP 桶限流（PG 实现，sha256 key，无明文 IP）
│   ├── client/api.ts    # 唯一浏览器 fetch 传输层（ESLint 守卫）
│   ├── query/           # provider / keys / apiQueryOptions
│   ├── models/          # zod DTO 单源
│   └── example/         # 领域模块：queries(server-only)
└── components/
    ├── ui/              # shadcn 风格原语
    └── <feature>/
```

## 3. 核心数据流

```
提交 → POST /api/items（withApi → zod → IP 限流 → 插入行 → queue.send）
     → 前台轮询 GET /api/items/{publicId}（终态停）
worker（QUEUE_CONCURRENCY 实例，LISTEN/NOTIFY 即时唤醒）
     → pipeline → 单事务持久化 → 失败 throw → 退避重试 → 终态落盘
     → 全程 emitEvent → sinks 幂等消费
```

## 4. 领域专项纪律

〔替换 AGENTS.md「本产品核心资产」后，把对应纪律写在这里〕
