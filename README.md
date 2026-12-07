# AI Web Application Development Stack (AIWD Stack)

> 一套从生产项目中抽象出来的全栈开发范式：让任何新项目在 10 分钟内获得与成熟生产项目同级的架构、规范、安全、部署与 AI 协作体系。

[![Stack](https://img.shields.io/badge/stack-AIWD%20v1-blue)](./docs/00-overview.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](./LICENSE)

## 这是什么

AIWD Stack 不是框架，而是一套**开发范式（Development Paradigm）**：分层架构 + 单一事实源纪律 + 队列/事件化 + 安全默认 + SEO/GEO 内建 + Apple Design UI 审计 + 子代理协作协议。它提炼自长期运行的生产系统（Next.js 16 · PostgreSQL · pg-boss · Drizzle · Tailwind v4），但范式本身与技术栈解耦——每个决策都附带「为什么」，换栈时替换的是实现，不是纪律。

## 五分钟上手

```bash
# 1. 克隆范式仓库
git clone https://github.com/Travisun/aiwd-stack.git

# 2. 从模板创建新项目（交互式：项目名 / 端口 / 数据库）
./scripts/init-project.sh my-new-app ~/projects/my-new-app

# 3. 启动本地环境
cd ~/projects/my-new-app
docker compose up -d        # PostgreSQL
pnpm install
cp .env.example .env
pnpm db:migrate
pnpm dev                    # http://localhost:3000
```

新项目出生即自带：

- `AGENTS.md` 工程总纲（AI 编码代理的唯一事实源）
- 分层单向依赖骨架（`app → lib → core → db`）
- 队列门面 + 领域事件总线（Hook 化 / Event 化）
- API 契约层（withApi + Zod + 统一错误出口）
- 安全默认（SSRF 防护 / IP 桶限流 / 安全响应头 / 回环绑定）
- SEO / GEO 内建（sitemap / robots / llms.txt / JSON-LD / IndexNow）
- **默认 UI 设计系统「暖纸感编辑风」**（全套 oklch token + shadcn 风格原语 14 件 + 主题切换，开箱即用）
- Docker 三形态（dev / server / prod 自包含）+ 健康探针
- 版本化发版脚本（git tag 即发布审计日志）
- 三张审计清单（每页 SEO/GEO 审计 · Apple Design UI 审计 · 交付验收）

## 仓库地图

| 目录 | 内容 |
|---|---|
| `docs/` | 范式全册（00-12）：架构、数据库、队列事件、API、前端、安全、SEO/GEO、部署、测试、子代理协作、UI 审计、脚手架 |
| `templates/project/` | 可直接复制的项目骨架（配置 + 源码骨架 + 文档模板） |
| `checklists/` | 三张审计清单（每页 SEO/GEO · Apple Design UI · 交付验收） |
| `scripts/` | `init-project.sh` 脚手架 · `audit-seo-geo.mjs` · `audit-ui-apple.mjs` · `release.sh` |
| `agents/` | 子代理角色定义（architect / implementer / auditor / releaser / doc-keeper） |

## 范式的十根支柱

1. **单一事实源（Single Source of Truth）** —— 每类知识只有一个权威位置，其余全是引用。
2. **分层单向依赖** —— `app → lib → core → db`，下层永不感知上层。
3. **契约先行** —— API 出入参、DTO、事件负载全部 Zod/TS 类型单源。
4. **队列化与事件化** —— 长任务走队列，状态变迁发领域事件，消费侧幂等。
5. **安全默认** —— SSRF 闸门、限流不留明文 IP、回环绑定、安全响应头默认下发。
6. **SEO/GEO 以身作则** —— 工具站自身必须通过自己的审计标准。
7. ** Hook 化扩展点** —— 行为通过注册表/事件订阅扩展，不修改核心逻辑。
8. **可验证交付** —— 四件套全绿 + 实机验收，失败如实报告。
9. **版本化发版** —— annotated tag 文案即发布审计日志。
10. **AI 原生协作** —— AGENTS.md 总纲 + 子代理角色 + worktree 并行，AI 是一等公民开发者。

## 适用范围

- 中小型全栈 Web 应用（工具站 / SaaS / 内容站 / API 服务）
- 单人 + AI 代理团队，或小团队多会话并行开发
- 单机 Docker 部署到多云（CF / Vercel / 自有服务器 Nginx 反代）

## License

MIT
