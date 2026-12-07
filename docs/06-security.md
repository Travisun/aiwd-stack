# 06 · 安全设计规范（security）

> 涉及出站请求、用户输入、部署拓扑前必读。安全默认必须内建，不是可选优化。

## 1. 出站请求安全（SSRF 防护，若产品有抓取行为则必读）

实现于 `lib/fetcher/guard.ts`：

- **协议白名单**：仅 http(s)，仅公网目标。
- **DNS 解析后逐地址核验**：IPv4 私网/保留段区间表 + IPv6 前缀判定；任一地址命中内网即拒绝。
- **重定向逐跳重过闸门**：手动跟随 redirect（上限 5 跳），每跳重新核验——防 302 跳内网。
- **Pinned DNS（TOCTOU 闭环）**：核验通过后，连接层 `lookup` 替换为「只返回已核验地址」的固定实现，消除「检查时公网、连接时被 DNS 翻转为内网」的窗口（DNS rebinding 防护的关键一环）。
- **总预算闸门**：抓取阶段总预算（`SCAN_TOTAL_BUDGET_MS`）从入口起算，单请求 timeout = min(单请求上限, 剩余预算)；预算耗尽按不可达返回，长尾不拖垮 worker。
- **响应边界**：响应体大小上限（默认 3MB）、单请求超时 15s、重定向上限 5。
- TLS 证书错误不中断抓取（交评分/检查项判定），但**入站**代理一律严格校验。

## 2. 入站安全

| 面措施 |
|---|
| 同源校验 `withApi`（Origin 检查） |
| Zod 输入校验（422 出口），URL 类输入必须规范化后使用 |
| IP 桶限流（多层，sha256 key 不留明文 IP） |
| 管理端 API 独立 token（`ADMIN_TOKEN`，默认关闭） |
| 安全响应头统一在 `next.config.ts` headers() 下发：`X-Content-Type-Options: nosniff` · `Referrer-Policy: strict-origin-when-cross-origin` · `X-Frame-Options: SAMEORIGIN` · `Permissions-Policy`（禁摄像头/麦克风/地理位置）· HSTS 仅「生产 + https APP_URL」下发（防止本地 http 联调被锁死） |
| `poweredByHeader: false`（不泄露框架指纹） |

## 3. 部署拓扑安全

- **应用端口只绑回环**（compose `127.0.0.1:PORT:PORT`）：公网唯一入口是 Nginx 反代——这是 TRUST_PROXY 语义成立的安全前提。
- DB 端口不出宿主机；密码走 compose env 必填校验（`${VAR:?set VAR}`）。
- 容器非 root 用户运行；healthcheck 内建。
- CDN 场景明确信任链：Cloudflare（SSL + CDN）→ Nginx（SNI 分流/终结）→ 回环应用。
- 反代信任声明三态 `TRUST_PROXY=direct|nginx|cloudflare`，部署形态变更时必须同步。

## 4. 缓存与隐私

- API 一律 `no-store, must-revalidate`（轮询/统计/提交必须实时）。
- 页面缓存策略显式分档（robots 5min / sitemap 1h / 内容页 1d+SWR / 静态资源 immutable 1 年）；dev 静态资源 `no-store` 防旧字节复用。
- 不存明文 IP/PII；日志不打敏感值；Cookie 同意门控（见 docs/05 §6）。

## 5. 安全自查清单（每次涉及安全面的改动走一遍）

- [ ] 新增出站请求是否过 guard + pinned DNS？
- [ ] 新增输入是否过 Zod + 规范化？
- [ ] 新增端点是否有限流与同源校验？
- [ ] 新增存储是否涉 PII？是否明文？
- [ ] 新增 cookie/本地存储是否归入 consent 分类？
- [ ] 部署拓扑变更后 TRUST_PROXY 与回环绑定是否仍成立？
