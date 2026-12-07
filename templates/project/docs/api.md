# API（api）

> 改 API 路由、DTO、限流前必读。

## 契约纪律

- 包装器：`withApi(req, h)`（Origin 同源校验 + 统一错误出口）。鉴权出现时扩展 withUser/withAdmin。
- 校验：`parseWith(schema, await jsonBody(req))`（zod，422 `validation_failed`）。
- 响应：成功 `ok(data)`；错误 `throw AppError(msg, status, code)` → `{ error, code }`。
- 出参 schema 单源 `src/lib/models/`；取数单源 `src/lib/<domain>/queries.ts`（API 与 RSC 页面共用）。

## 端点

### POST /api/items
提交任务。管线：zod → IP 桶限流（429 `rate_limited`）→ 插入 items(queued) →
`queue.send`（send 失败回滚插入行）→ `ok({publicId, cached})`。

### GET /api/items/{publicId}
任务状态/结果（公开）。不存在 → 404 `not_found`。前台轮询数据源。

### GET /api/health
`{status: "ok"|"degraded", checks: {db}, time}`（DB 不通 → 503）。部署探针。

## 限流实现（lib/rate-limit.ts）

- 桶：`sha256(bucket|window|ip)` 为 key，固定窗口原子自增（INSERT .. ON CONFLICT），跨窗口自动重置。
- 隐私：不存明文 IP；过期行 2% 概率惰性清理。
- IP 提取按 `TRUST_PROXY`（direct→"local" 单桶 / nginx→X-Real-IP / cloudflare→CF-Connecting-IP）。
  安全前提：应用端口不对公网直连（compose 只绑回环）。
