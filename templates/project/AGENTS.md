# AGENTS.md — 工程规则总纲（唯一事实源）

> 本文件是本仓库工程规则的唯一权威入口。领域规则拆分在 `docs/`，与本总纲冲突时**以本总纲为准**。
> CLAUDE.md 只做指针转发，禁止新增规则。
> （AIWD Stack 模板：占位符用「〔…〕」标注，首周定制时替换为你的领域内容。）

## 一、红线（任何任务任何理由不得违反）

1. **禁止盲改盲修（最高级别）**：任何改动必须满足三前置——拟改文件最新版完整通读 + 影响面枚举 + 调用方核对。禁止「改动小所以例外」「先改了再看」。
2. **先懂系统再动手**：施工前必须了解整体架构（读 `docs/architecture.md`）。禁止只看单个文件就动手。
3. **先读后改，全读最新版**：Edit/覆盖写/删除的定位必须以最近一次完整 Read 为准，禁止凭记忆/摘要/转述编辑。
4. **不破坏现有功能**：红线优先级高于任何新功能与进度要求。
5. **符合既有架构**：分层依赖单向 `app → lib → core → db`；core 不依赖 lib/app；相同逻辑 ≥2 处必须收拢共享模块；魔法值一律提取常量（业务参数进 `src/core/config.ts`）。
6. **交付完整性**：接到任务先建任务清单（TodoWrite），逐项完成核对后才可交付。
7. **任务边界提交纪律**：每次接受新任务前必须先 commit 上一个任务的全部工作（详细中文备注，一个里程碑一个 commit）。
8. **改动后全面回评**：受影响面 = 改动触及的所有直接/间接消费方（API 出入参、zod 契约、组件消费点、词典键、文档），逐一核对。「只验证改动点本身不算完成」。
9. **构建/测试验证链**：实现期允许 `tsc --noEmit` 与 `vitest run`；完整四件套（lint / tsc --noEmit / test / build）在用户明示「发布」时全部跑绿。

## 二、强制施工流程（七阶段）

1. **全局理解**：读本文件 + 相关 docs 领域文档。
2. **完整分析**：产出实施方案（新功能进 plan mode 走审批）。
3. **施工修改**：先全文通读再改。
4. **测试**：核心纯函数资产改动必须补/改 vitest 用例（`src/**/*.test.ts`）。
5. **验收**：UI 改动必须实机验证（dev server 实测 + 页面 200 + 数据正确渲染），如实报告结果。
6. **回炉**：不通过回第 2 阶段，禁止直接打补丁。
7. **最终确认**：如实报告，失败就说失败。

## 三、并行会话 Git 协作

- 分支先行：`git worktree add .worktrees/<task-slug> -b task/<yyyymmdd>-<task-slug>`；禁止在 main 直接提交（首个里程碑级提交允许直接落 main，此后按此纪律执行）。
- 互不干扰：禁止触碰他人 worktree。
- 合并协议：分支先并最新 main，跑满四件套；`git merge --no-ff` 保留任务边界。
- 同一时刻全仓只允许一个会话合并。

## 四、目录索引（领域文档必读时机）

| 文档 | 必读时机 |
|---|---|
| `docs/architecture.md` | 任何代码改动前（分层/队列/数据流） |
| `docs/api.md` | 改 API 路由、DTO、限流 |
| `docs/frontend-architecture.md` | 改前端组件/页面/客户端数据流 |
| `docs/deploy.md` | 部署、发版、服务器运维 |

## 五、专项纪律

### 〔本产品核心资产——替换为你的领域〕
- 核心逻辑是纯函数资产：改动必须同批次完成 ① 实现 ② vitest 用例（含注册表完整性守卫）③ 文档同步。
- 改任何 evaluate/权重/阈值/聚合必须递增版本号常量，历史数据按版本渲染。

### 队列（pg-boss）
- `JobPayloads`（`src/core/queue.ts`）是作业类型唯一定义；`queue.send` 必须有对应 `queue.work` 注册（孤儿队列禁止合入）。
- options 禁止携带 undefined 值的键；handler 失败必须 throw（吞错 = 重试失效）。
- 长任务必须显式设 `expireInSeconds`（防默认过期判定误杀重投双跑）。

### 客户端数据流
- 组件内禁止裸 fetch（ESLint 强制）；读取走 `useQuery(apiQueryOptions(...))`，请求走 `@/lib/client/api`。
- 客户端安全的模块不得 import Node 侧模块（`src/lib/<domain>/types.ts` 是客户端/服务端共享边界，禁止加 node:* import）。

### 数据库
- drizzle 迁移：`pnpm db:generate` 生成；journal `when` 禁止手改；上线前 `pnpm db:migrate` 实核。
- schema 集中于 `src/db/schema.ts`，列注释写清业务语义与设计动机。

### 部署
- 部署必须由用户显式指令触发，默认只做本地实现与验证。
- 版本化发版：版本候选询问 → annotated tag（tag 文案即发布审计日志）→ `scripts/deploy-remote.sh`（`git describe --tags --always` 派生 APP_VERSION）。
