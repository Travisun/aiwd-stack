# 前端架构（frontend-architecture）

> 改前端组件/页面/客户端数据流前必读。

## 1. 三条铁律（第 1 条 ESLint 强制）

1. **组件里禁止直接 `fetch`**：读取走 `useQuery(apiQueryOptions({ queryKey, url, schema }))`，请求走 `@/lib/client/api` 的 `postJson`。错误契约 `ApiClientError(message, status, code)`，code 映射 i18n 文案。
2. **首屏数据服务端查**：page.tsx（RSC）直查 `src/lib/<domain>/queries.ts`（server-only）以 props 下发 DTO；绝不出 db 行对象/Date（统一 toISOString）。
3. **模型形状归 Zod**：DTO schema 单源于 `src/lib/models/`；`z.looseObject` 建模 UI 消费字段（边界强校验，未知字段保留）。

分工口诀：**server state 归 TanStack Query，client state 归 React state/Zustand，模型形状归 Zod，HTTP 归 api.ts。**

## 2. 客户端/服务端模块边界

- `src/lib/<domain>/types.ts` 是**客户端安全边界**：不得 import 任何 `node:*` 模块或 db（STAGES、常量住这里）。
- 客户端组件 import 服务端模块会把 Node 图拖进浏览器 bundle → 打包 panic。
- server-only 取数收口 queries.ts（带 `import "server-only"`）。

## 3. 主题与 token（默认设计系统：暖纸感编辑风）

- **默认设计系统已内置**：globals.css 携带完整「暖纸感编辑风」token（mcp.so 同款 oklch 原值）
  与 `components/ui/` 全套原语（button/card/badge/input/tabs/dialog/tooltip/dropdown-menu/
  separator/skeleton/spinner/empty-state/table/toaster），开箱即用，无需 shadcn init。
- 设计语言：浅色暖沙中性主题（hue 75 sand）+ 墨黑主按钮，全站近乎无彩色；
  暗色纯 neutral 灰阶；彩色只出现在状态徽章与 hero 渐变光斑。
- Tailwind v4：globals.css `@import "tailwindcss" source(none)` + `@source` 白名单 + `@custom-variant dark`。
- Token：明暗两套 oklch 全量；改主题 = 改 token，不改组件。
- `--radius: 0.625rem` 四档映射；阴影纪律=卡片靠 1px 细边框（--shadow-card 极轻），浮层才用 `--shadow-float`；状态色 --success/--warning/--destructive 单源。
- 数字展示一律 `tabular-nums-mono`；长文排版用 `.post-body`（替代 typography 依赖）；
  装饰（.dot-grid/.glow-orb/.animate-drift-*）在 `prefers-reduced-motion` 下关停。
- 主题切换：next-themes（.dark 类模式），`components/shell/theme-toggle.tsx` 开箱可用。

## 4. Cookie 同意（若引入持久化偏好）

单源 `lib/consent.ts`：分类 necessary/preferences/analytics；新增任何持久化存储前必须先归入 consent 分类并在此文档登记；法务三件套 /terms /cookies /privacy。

## 5. 工具站自身 SEO（以身作则）

根布局 `generateMetadata` + OG/Twitter、`robots.ts`（/api/ 禁止）、`sitemap.ts`、JSON-LD 按需补充、`<html lang>` 随 locale。每页交付前跑 AIWD Stack `scripts/audit-seo-geo.mjs`。
