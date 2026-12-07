# 部署标准（deploy）

> 部署必须由用户显式指令触发，默认只做本地实现与验证。

## 1. 三形态

- `docker-compose.yml`：dev（仅 PG 回环端口）
- `docker-compose.server.yml`：server（宿主机已有 PG，应用容器回环绑定）
- `docker-compose.prod.yml`：prod 自包含（内置 PG + migrate one-shot + app）

## 2. 发布前四件套（全绿方可部署）

```bash
pnpm lint && pnpm tsc --noEmit && pnpm test && pnpm build
```

## 3. 版本化发版（四步，tag 即审计日志）

1. 版本询问：semver 候选 2-3 个请用户选。
2. 打 annotated tag。
3. tag 文案即发布审计日志（分类详录全部变动，禁止裸 tag）。
4. 推送 GitHub + `scripts/deploy-remote.sh <ssh-alias> <remote-path>` + 健康检查循环。

`APP_VERSION` 唯一事实源 = git tag（`git describe --tags --always`），Docker build ARG 注入。

## 4. 部署链路标准

```
CDN/SSL 层 → Nginx 反代（或 stream 层 SNI 分流，多站点单机共存）→ 127.0.0.1:<PORT> 应用容器
```

- 应用端口只绑回环（TRUST_PROXY 语义的安全前提）。
- Nginx 缓存：`/_next/static/` immutable 1 年；HTML 不缓存；API no-store。
- stream 层 SNI 分流架构下，**不可在 HTTP 上下文 `listen 443 ssl`**（bind 冲突 + 重定向循环）。

## 5. 运维要点

- 探针：`curl http://127.0.0.1:<PORT>/api/health`（`{"status":"ok","checks":{"db":"ok"}}`）
- PG：数据卷持久化；备份 pg_dump cron + 异地存储；恢复步骤必须演练过。
- 日志：compose logs / pm2 logs --nostream。
