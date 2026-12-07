# 08 · Docker 部署与交付规范（deploy）

> 部署 / 发版前必读。**部署必须由用户显式指令触发**，默认只做本地实现与验证。

## 1. Docker 三形态

| 文件 | 形态 | 适用 |
|---|---|---|
| `docker-compose.yml` | dev：仅 PG（回环端口） | 本地开发 |
| `docker-compose.server.yml` | server：宿主机已有 PG，应用容器接入 | 宝塔/已有 PG 的服务器 |
| `docker-compose.prod.yml` | prod 自包含：内置 PG + **migrate one-shot 容器** + app | 单机全家桶 |

## 2. Dockerfile 标准（多阶段模板）

- **三阶段**：deps（拷依赖清单最大化层缓存）→ build（`APP_VERSION` 由 `git describe --tags --always` 派生注入）→ runner。
- `node:<LTS>-alpine`；非 root 用户（`app:app`）；`NEXT_TELEMETRY_DISABLED=1`。
- runner 拷贝面按「**运行期 import 图完整性**」显式枚举——运行期 fs 读取的数据目录（如 `src/content`）容易漏，漏了就是运行期 404/兜底页。
- `HEALTHCHECK` 打真实 `/api/health`（探 DB）。
- 出站稳定性 env（实证有效）：`NODE_OPTIONS=--dns-result-order=ipv4first --no-network-family-autoselection`。
- `serverExternalPackages`：pg / pg-boss 等重依赖保持外部化，不打进 server bundle。

## 3. 部署链路

```
Cloudflare（SSL + CDN + DNS）
  → Nginx :443 stream 层 SNI 分流（多站点单机共存；新增站点必须登记 SNI 表）
  → Nginx HTTP listener（SSL 终结 + 反代）
  → 127.0.0.1:<port> 应用容器/PM2
```

- **不可在 HTTP 上下文 `listen 443 ssl`**——与 stream 层冲突（bind 冲突 + 重定向循环）。
- Nginx 缓存纪律：`/_next/static/` immutable 1 年；HTML 不缓存（动态渲染）。
- 静态嵌入资源（public/ 内第三方引用脚本）rsync 不可漏传。

## 4. 本地构建的预渲染污染防线（2026-12-07 事故级教训）

> 发版模式为「本地 `next build` → rsync `.next/` → 服务器 `next start`」时，**构建机就是所有静态产物的内容事实源**。Next App Router 默认会把「看起来无动态依赖」的 GET 路由（含 route handler 与 `sitemap.ts`/`robots.ts` 元路由）在**构建期执行一次**并把输出固化进产物——服务器运行期只是复读这份快照，路由函数不再执行。

**事故实录**：本地构建时 `.env` 是开发值（`APP_URL=http://localhost:3200`）+ 本地开发库可连 → `/sitemap.xml`、`/robots.txt` 被预渲染固化 → rsync 上线后，线上 sitemap 全量 localhost 且携带本地库 355 条报告 URL；而 feed.xml/llms.txt 因实现细节未被静态优化、运行时渲染读服务器 env，一直正确——「部分文件错、部分文件对」正是逐路由静态优化判定的典型指纹。

**防线规则（新项目必须全部落实）**：

1. **env / DB 依赖的路由必须 `export const dynamic = "force-dynamic"`**——robots、sitemap、feed、报告分块等一切读取 `config.appUrl` 或查库的元路由无一例外；路由自带 `s-maxage` 边缘缓存，动态渲染成本可忽略。
2. **仓库必须提交 `.env.production`**（`next build` 读取、覆盖 `.env` 开发值；仅含 `APP_URL=https://<正式域名>` 等无机密项）——即使未来某路由被意外静态优化，内联的也是正式域名而非 localhost。
3. **发版前产物审计**（四件套之外追加）：
   ```bash
   # 预渲染清单核对：不应出现 env/DB 依赖的路由（_global-error 等框架页除外）
   cat .next/prerender-manifest.json | python3 -c "import json,sys; print(list(json.load(sys.stdin)['routes']))"
   # 运行时 bundle 无 localhost 残留（.map 命中注释文字可忽略，.js 命中即污染）
   grep -rln "localhost" .next/server --include="*.js" | grep -v ".map"
   ```
4. **rsync 白名单纪律**：只同步 `.next/` + `public/`；`.env` / 数据库 / 服务器配置永远不进同步面（本项目事故排查时曾引发"是否破坏了服务器 .env"的误担心——白名单本身就是安全边界）。

## 5. 发布前四件套（全绿方可部署）

```bash
pnpm lint && pnpm tsc --noEmit && pnpm test && pnpm build
```

## 6. 版本化发版（四步，tag 即审计日志）

1. 版本询问：semver 候选 2-3 个请用户选。
2. 打 annotated tag。
3. **tag 文案即发布审计日志**：分类详录全部变动，禁止裸 tag。
4. 推送 GitHub + 部署（`scripts/release.sh` / `deploy-remote.sh`）+ 健康检查循环。

`APP_VERSION` 唯一事实源 = git tag（`git describe --tags --always`），注入构建产物展示。

## 7. 健康探针与运维

- 探针：`curl http://127.0.0.1:<port>/api/health` → `{"status":"ok","checks":{"db":"ok"}}`。
- 部署脚本内置健康检查循环（如 12 次 × 5s），失败即 exit 1。
- 日志：PM2（`pm2 logs --nostream`）或 compose logs；worker 注册计数为 boot 回归口径。
- 数据库备份：pg_dump cron + 异地对象存储；恢复步骤必须演练过。
