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

## 4. 发布前四件套（全绿方可部署）

```bash
pnpm lint && pnpm tsc --noEmit && pnpm test && pnpm build
```

## 5. 版本化发版（四步，tag 即审计日志）

1. 版本询问：semver 候选 2-3 个请用户选。
2. 打 annotated tag。
3. **tag 文案即发布审计日志**：分类详录全部变动，禁止裸 tag。
4. 推送 GitHub + 部署（`scripts/release.sh` / `deploy-remote.sh`）+ 健康检查循环。

`APP_VERSION` 唯一事实源 = git tag（`git describe --tags --always`），注入构建产物展示。

## 6. 健康探针与运维

- 探针：`curl http://127.0.0.1:<port>/api/health` → `{"status":"ok","checks":{"db":"ok"}}`。
- 部署脚本内置健康检查循环（如 12 次 × 5s），失败即 exit 1。
- 日志：PM2（`pm2 logs --nostream`）或 compose logs；worker 注册计数为 boot 回归口径。
- 数据库备份：pg_dump cron + 异地对象存储；恢复步骤必须演练过。
