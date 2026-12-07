# 04 · API 契约规范（api-contracts）

> 改 API 路由、DTO、限流前必读。

## 1. 契约纪律

| 关注点 | 规范 |
|---|---|
| 包装器 | `withApi(req, handler)`：Origin 同源校验 + 统一错误出口。鉴权需求出现时扩展 `withUser`/`withAdmin`（token 中间件），不在 handler 内散写 |
| 校验 | `parseWith(schema, await jsonBody(req))`；zod 校验失败 → 422 `validation_failed` |
| 成功响应 | `ok(data)` |
| 错误响应 | `throw AppError(message, status, code)` → 统一 `{ error, code }`，禁止各路由自造错误形状 |
| 出参 schema | 单源 `lib/models/*.ts`；取数单源 `lib/<domain>/queries.ts`（API 与 RSC 共用） |
| HTTP 语义 | 400 非法输入 / 404 不存在 / 422 校验失败 / 429 限流 / 503 依赖不可用 |

## 2. 路由纪律

- route handler 保持薄壳：解析参数 → 调 lib 层 → 返回。业务逻辑禁止写在路由文件里。
- 每个 API 域必须有 health 探针（`GET /api/health`）：`{status, checks: {db}, time}`，DB 不通返回 503——部署脚本以此为门。
- 公开只读端点注意分页上限（如 `limit` clamp ≤ 50）。
- 管理端 API 独立 token 鉴权（env `ADMIN_TOKEN`），默认关闭。

## 3. 限流（IP 桶模式）

实现于 `lib/rate-limit.ts`：

- 桶 key = `sha256(bucket|ip)`，固定窗口原子自增（`INSERT .. ON CONFLICT`），跨窗口自动重置。
- **不存明文 IP**（隐私 + 泄漏面收敛）；过期行 2% 概率惰性清理。
- IP 提取按 `TRUST_PROXY` 三态：`direct`（本地直跑，单桶）/ `nginx`（X-Real-IP）/ `cloudflare`（CF-Connecting-IP）。
- **安全前提**：应用端口不对公网直连（compose 只绑回环），否则限流可被伪造绕过。
- 多层限流组合示例：每 IP 每小时 + 每 IP 每日 + 单资源每日。
- 重复提交去重：同参数窗口内 completed 直接复用结果（`cached: true`），pending 去重防重复排队。

## 4. 客户端消费

- 读取：`useQuery(apiQueryOptions({ queryKey, url, schema }))`（Zod 运行时校验出参）。
- 请求：`@/lib/client/api` 的 `postJson` / `requestSafe`。错误契约 `ApiClientError(message, status, code)`，code 映射 i18n 文案。
- 组件内禁止裸 fetch（ESLint 强制，见模板 eslint.config.mjs）。
