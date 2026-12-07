# 每页 SEO/GEO 标准化审计清单（Per-Page Audit）

> 每新增/修改一个页面必走。自动扫描：`node scripts/audit-seo-geo.mjs <base-url>`；本清单覆盖脚本无法判定的语义项。

## A. 可抓取与索引

| # | 检查项 | 判定 |
|---|---|---|
| A1 | 状态码 2xx，重定向链 ≤ 2 跳 | fail: 4xx/5xx、>2 跳 |
| A2 | robots meta / X-Robots-Tag 无 noindex | fail: noindex |
| A3 | rel=canonical 存在、绝对 URL、self-referencing | fail: 缺失/相对/指向他页 |
| A4 | 页面已收录进对应 sitemap | warn: 缺失 |
| A5 | URL 结构：小写、无 session id、query < 4、路径 < 120 | warn: 违反 |

## B. 元数据与内容

| # | 检查项 | 判定 |
|---|---|---|
| B1 | title 存在，10–65 字符，全站唯一 | fail: 缺失/超界/重复 |
| B2 | meta description 存在，50–160 字符 | fail: 缺失；warn: 超界 |
| B3 | h1 恰好一个 | warn: 缺失或 >1 |
| B4 | 标题层级无跳级（h1→h2→h3） | warn: 跳级 |
| B5 | img alt 覆盖 100%（空 alt 仅限装饰图） | warn: <100%，≥90% |
| B6 | `<html lang>` 与 charset 声明正确 | fail: 缺失 |

## C. 社交与结构化

| # | 检查项 | 判定 |
|---|---|---|
| C1 | OG 四件套（og:title/description/image/url） | fail: 缺 image/url |
| C2 | Twitter Card（summary_large_image 至少） | warn: 缺失 |
| C3 | JSON-LD 可解析且类型恰当（WebSite/Article/FAQ…） | warn: 缺失/解析失败 |
| C4 | 面包屑（多级页面） | note |

## D. GEO（生成式引擎优化）

| # | 检查项 | 判定 |
|---|---|---|
| D1 | llms.txt 覆盖本页（摘要或全量） | warn: 缺失 |
| D2 | robots.txt 对主流 AI 爬虫有明确策略（GPTBot/ClaudeBot/PerplexityBot…） | warn: 未声明 |
| D3 | 关键结论有稳定锚点与自包含段落（可引用性） | warn |
| D4 | 数据/统计带出处与时间戳 | warn |
| D5 | 内容不依赖纯 JS 渲染（SSR 可见正文 ≥ 80 词，或已有多级内容回退） | warn |

## E. 技术与性能

| # | 检查项 | 判定 |
|---|---|---|
| E1 | viewport 声明、移动可用 | fail: 缺 viewport |
| E2 | Cache-Control 符合分档（API no-store / 内容页 1d+SWR / static immutable） | warn: 错档 |
| E3 | 无框架指纹（X-Powered-By） | warn |
| E4 | 安全头齐备（nosniff / Referrer-Policy / X-Frame-Options / Permissions-Policy） | warn: 缺失 |
| E5 | 404 页定制含导航回流 | warn |

## 记分

pass=1 · warn=0.5 · fail=0（na 剔除）。**任何 fail 必须修复后才可交付**；warn 记入限期整改清单。
