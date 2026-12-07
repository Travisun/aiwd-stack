# 12 · 脚手架使用说明（scaffold）

## 快速开始

```bash
git clone https://github.com/Travisun/aiwd-stack.git
cd aiwd-stack
./scripts/init-project.sh my-app /path/to/my-app
```

## init-project.sh 做什么

1. 复制 `templates/project/` 到目标目录。
2. 全局替换占位符：`__PROJECT_NAME__`（package.json / compose container 名）· `__PORT__`（dev 端口）。
3. 运行 `pnpm install` 生成 `pnpm-lock.yaml`（Dockerfile 的 `--frozen-lockfile` 与 COPY 依赖它；pnpm 缺失时脚手架会告警，需手动补装后再 docker build），并自动执行 `pnpm db:generate` 生成初始迁移（`db:migrate` 依赖 `drizzle/meta/_journal.json`）。
4. `git init` + 首次提交（模板与 lockfile 原样入库，方便 diff 追溯范式变更）。
5. 输出启动清单提示。

## 启动清单（创建后照做）

```bash
cd /path/to/my-app
docker compose up -d            # PostgreSQL（dev 形态）
pnpm install
cp .env.example .env
pnpm db:migrate                 # 首次建表
pnpm dev                        # http://localhost:<PORT>
```

## 首周定制路径

1. 改 `AGENTS.md`：把「本产品核心资产」一节替换为你的领域（评分引擎 → 你的核心逻辑）。
2. 定 `db/schema.ts`：加你的表（列注释写语义与动机）。
3. 定领域模块：`src/lib/<domain>/`（types 客户端安全 / queries server-only / 纯函数资产 + vitest）。
4. 定 API：`src/app/api/`（withApi + parseWith + ok/AppError）。
5. 若有长任务：`core/queue.ts` 加 JobPayloads 类型 → `core/workers.ts` 注册 → `core/events.ts` 加事件 → `core/sinks.ts` 加幂等 sink。
6. 定 UI：默认设计系统「暖纸感编辑风」已内置（全套 oklch token + `components/ui/` 原语 14 件 + 主题切换），开箱即用；要换风格时改 `globals.css` 的 token（明暗两套）与 `components/ui/` 微调，**不改页面**。
7. 同步文档：`docs/architecture.md` 与 `docs/api.md` 模板随实现更新。
8. 跑三张审计清单自查，然后才谈功能迭代。

## 注意

- 模板中的默认值（端口 3000、PG 5434、并发 3）可改，但**改了必须同步** `.env.example` / compose / `core/config.ts` 默认值——三处真相违反单一事实源。
- 首个里程碑允许直接落 main；此后一律任务分支 + worktree 协作（docs/10 §4）。
