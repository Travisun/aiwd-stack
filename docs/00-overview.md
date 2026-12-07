# 00 · 范式总览与设计哲学（overview）

> AIWD Stack 的第一性原理。读其他文档前先读这篇——后面所有规范都是这篇的推论。

## 1. 设计哲学

### 1.1 范式先于框架

框架解决「怎么写代码」，范式解决「怎么维护一个系统」。AIWD Stack 的核心主张：

- **纪律可移植**：分层、单一事实源、契约先行、幂等消费——这些纪律在任何技术栈下都成立。
- **实现可替换**：pg-boss 可以换成 RabbitMQ，Drizzle 可以换成 Prisma，范式不变。
- **决策留痕**：每条规范附「为什么」（通常是一次生产事故或返工的教训）。没有为什么的规范禁止存在。

### 1.2 三条元原则

1. **唯一事实源**：每类知识（类型、配置、词典、规则、文档）有且只有一个权威位置；其他位置只能是引用或派生。两处真相 = 迟早漂移。
2. **边界显式化**：客户端/服务端边界、分层依赖边界、信任边界（TRUST_PROXY）必须用机制（ESLint 规则、`server-only`、类型检查）守护，不靠自觉。
3. **失败必须可见**：吞错 = 故障隐身。handler 失败必须 throw、发布失败必须留痕、健康检查必须探真实依赖。

### 1.3 AI 原生

本范式默认「一个人类 + 多个 AI 编码代理」的协作形态，因此：

- 规范写成 AI 可执行的指令（红线、前置条件、验收口径），不是建议。
- 每个仓库必须有 `AGENTS.md` 作为唯一规则入口，其他 agent 配置文件（CLAUDE.md 等）只做指针转发。
- 子代理按角色分工（见 `agents/`），每个角色有明确的输入/输出/禁区。

## 2. 技术栈基线（默认实现）

| 层 | 选型 | 为什么 |
|---|---|---|
| 框架 | Next.js（App Router）+ React + TypeScript strict | RSC 一体化前后端；类型即契约 |
| 包管理 | pnpm（frozen-lockfile） | 严格依赖图，workspace 白名单可控 |
| 数据库 | PostgreSQL + Drizzle ORM | SQL 透明、迁移即文件、schema 单源 |
| 队列 | pg-boss（复用 PG） | 无独立 MQ 运维；LISTEN/NOTIFY 即时唤醒 |
| 前端状态 | TanStack Query（server state）+ Zustand/React state（client state）+ Zod（形状） | 分工口诀见 docs/05 |
| UI | Tailwind CSS v4 + shadcn 风格原语 + oklch design token | 原子类 + 可审计的 token 层 |
| 测试 | vitest（纯函数资产随改随验） | 快、TS 原生 |
| Lint | ESLint flat config + 自定义守卫规则 | 把架构纪律变成门禁 |
| 运行时 | Node LTS（alpine 多阶段镜像，非 root） | 生产基线 |
| 部署 | Docker 三形态 + Nginx 反代 + 健康探针 | 单机可全栈，可上云 |

## 3. 文档地图（本仓库）

| 文档 | 主题 | 必读时机 |
|---|---|---|
| `01-architecture.md` | 分层架构与目录宪法 | 任何代码改动前 |
| `02-database.md` | Drizzle/PG 规范 | 改 schema/迁移前 |
| `03-queue-events.md` | 队列化 + 事件化 + Hook 化 | 加任务/事件/扩展点前 |
| `04-api-contracts.md` | API 契约与错误出口 | 改 API 前 |
| `05-frontend.md` | 前端数据流与 UI 选型定制 | 改组件/页面前 |
| `06-security.md` | 安全设计规范 | 涉及出站请求/用户输入/部署前 |
| `07-seo-geo.md` | SEO/GEO 规范与页面审计 | 新页面/改路由前 |
| `08-deploy.md` | Docker 与交付规范 | 部署/发版前 |
| `09-testing.md` | 测试策略 | 写代码时 |
| `10-agents-collab.md` | AGENTS.md 体系与子代理协作 | 派发/接受任务前 |
| `11-ui-audit.md` | Apple Design UI 审计 | UI 里程碑验收前 |
| `12-scaffold.md` | 脚手架使用说明 | 新项目启动时 |

## 4. 新项目启动路径

```
克隆本仓库
  → scripts/init-project.sh <name> <path>     # 生成项目骨架
  → 读 templates/project/AGENTS.md            # 这是新项目的规则总纲
  → 按 docs/12-scaffold.md 走完启动清单
  → 首个里程碑直接落 main，此后按任务分支纪律
```
