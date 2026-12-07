# 07 · SEO / GEO 规范（seo-geo）

> 新页面 / 改路由前必读。原则：**工具站自身必须以身作则**——先用本规范的审计脚本审计自己，再谈检测别人。

## 1. 内建基线（每个页面默认获得）

| 项 | 实现 |
|---|---|
| Metadata | 根布局 `generateMetadata` 单源：title 模板 / description / canonical / OG / Twitter Card |
| robots | `robots.ts`：`/api/` 禁止；其余允许 |
| Sitemap | `sitemap.ts`（静态页）+ 分片 sitemap（动态内容，`sitemap-builder.ts`）；`sitemap-pages.xml` 常驻页 |
| llms.txt | `/llms.txt` 摘要 + `/llms-full.txt` 全量（GEO：生成式引擎可读） |
| JSON-LD | 页面按需补充（WebSite / Article / FAQPage / BreadcrumbList） |
| favicon | favicon.svg + apple-touch |
| lang | `<html lang>` 随 locale / cookie |
| IndexNow | key 文件端点 + 变更即时推送（经事件总线 sink，内容哈希去重） |
| RSS | `/feed.xml` |
| 缓存分档 | robots 5min / sitemap 1h+SWR / 内容页 1d+7d SWR / `/_next/static` immutable / API no-store |

## 2. GEO（生成式引擎优化）专项

GEO 的目标：让 LLM 与 AI 爬虫能够**访问、理解、引用**你的内容。

- **AI 爬虫可访问性**：robots.txt 明确声明 GPTBot/ClaudeBot/PerplexityBot 等（允许或拒绝是策略，但必须有意识决策并文档化）；不为 AI 爬虫设置指纹墙。
- **内容可引用性**：关键结论有稳定锚点（标题层级清晰、段落自包含、数据带出处）；报告/统计类页面提供可机读版本。
- **机器可读性**：llms.txt 双形态（摘要/全量）；关键数据端点返回结构化 JSON。
- **实体与语义**：组织/作者/产品实体用 JSON-LD `sameAs` 串联网络身份。

## 3. 页面级标准化审计

每新增/修改一个页面，跑 `scripts/audit-seo-geo.mjs <base-url>` 并对照 `checklists/seo-geo-per-page.md`。审计覆盖：

- 状态码与重定向链（≤2 跳）
- title（10-65 字符）/ description（50-160）唯一且达标
- canonical 存在且绝对、与 self-referencing 一致
- h1 恰好一个、标题层级无跳级
- img alt 覆盖率、lang/charset、OG/Twitter 完整
- robots meta 无 noindex、页面在 sitemap 中
- JSON-LD 可解析、llms.txt 覆盖本页
- viewport/移动可用性、Cache-Control 符合分档

脚本输出逐项 pass/warn/fail + 总分，CI 可挂 fail 阈值。**审计先审自己（本站全页跑绿），再审产品目标页。**

## 4. 内容 SEO 纪律

- URL 结构：小写、无 session id、query < 4、路径 < 120 字符。
- 站点变更（增删页面/域名变更）必须同步：sitemap → llms.txt → IndexNow 推送 → 法务页检查。
- 404 页与 not-found 必须定制（含导航回流）。
