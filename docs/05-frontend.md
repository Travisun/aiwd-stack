# 05 · 前端架构与 UI 选型定制（frontend）

> 改前端组件 / 页面 / 客户端数据流前必读。

## 1. 三条铁律（第 1 条 ESLint 强制）

1. **组件里禁止直接 `fetch`**：读取走 `useQuery(apiQueryOptions({ queryKey, url, schema }))`，请求走 `@/lib/client/api`。错误契约 `ApiClientError`，code 映射 i18n。
2. **首屏数据服务端查**：page.tsx（RSC）直查 `lib/<domain>/queries.ts`（server-only）以 props 下发 DTO；绝不出 db 行对象/Date（统一 toISOString）。
3. **模型形状归 Zod**：DTO schema 单源 `lib/models/`；`z.looseObject` 建模 UI 消费字段（边界强校验、未知字段保留）。

分工口诀：**server state 归 TanStack Query，client state 归 React state/Zustand，模型形状归 Zod，HTTP 归 api.ts。**

## 2. 客户端/服务端模块边界

- 每个领域有一个**客户端安全边界文件**（`lib/<domain>/types.ts`）：只含类型与常量（STAGES、CATEGORY_IDS 等），禁止 import `node:*` 或 db。
- 客户端组件 import 服务端模块会把 Node 图拖进浏览器 bundle（打包期 panic）。server-only 取数全部收口 queries.ts。

## 3. UI 选型与定制体系

| 层 | 选型 | 定制方式 |
|---|---|---|
| 原子样式 | Tailwind CSS v4 | `globals.css`：`@import "tailwindcss" source(none)` + `@source` 白名单（只扫 src/）+ `@custom-variant dark` |
| Design Token | oklch 变量（全套 shadcn 语义 + `--radius/--success/--warning/--destructive/--shadow-card/--shadow-float/--shadow-focus`） | **默认内置「暖纸感编辑风」**（浅色暖沙 hue 75 + 墨黑主按钮，暗色纯 neutral；mcp.so 同款 token 原值）——改主题 = 改 token，不改组件 |
| 组件原语 | shadcn 风格（Radix + CVA），模板已全套内置 | `components/ui/` 本地持有、可自由改，不追上游版本 |
| 图标 | lucide-react | 统一 stroke-width |
| 主题切换 | next-themes（.dark 类模式，shell/theme-toggle 开箱可用） | class 策略 |
| Toast | sonner（toaster 宿主已挂根布局） | 统一出口 |
| 字体 | @fontsource-variable/inter（本地自托管，禁外链 Google Fonts） | 数字展示一律 `tabular-nums-mono` |

**Token 纪律：**

- `--radius: 0.625rem`（10px 基准）向下映射四档；全站圆角只用 token 档位。
- 阴影纪律：卡片靠 1px 细边框（`--shadow-card` 极轻），仅浮层用 `--shadow-float`。
- 状态色单源：分数环/徽章/告警一律消费 `--success/--warning/--destructive`，禁止散落硬编码色值。
- 彩色克制：全站近乎无彩色，彩色只出现在状态徽章与 hero 渐变光斑（.glow-orb）。
- 动效装饰（点阵/光斑/漂移）必须在 `prefers-reduced-motion` 下关停。
- 长文排版用 `.post-body`（替代 @tailwindcss/typography 依赖）。

## 4. 页面形态清单

| 形态 | 数据 | 适用 |
|---|---|---|
| RSC 直查 | `get*` 直查（props 下发 DTO） | 首页/列表/静态页 |
| RSC 骨架 + 客户端轮询 | initialData 注入 + `useQuery` 轮询（终态停） | 异步任务详情 |
| 纯静态 | 内容文件（gray-matter + marked） | 博客/文档 |

## 5. i18n（多语）

- `lib/i18n/shared.ts`：Locale 注册表、默认语言、Accept-Language 协商、cookie 名。
- 词典分册：`dict/<default-locale>.ts` 是 DictKey 类型事实源；其余语言类型层全量覆盖（缺键 = 编译错）。
- 新增键流程：默认语加键 → 其余语言补键 → 组件 `t("key")`。
- 切换 = cookie + `<html lang>` 同步更新。

## 6. Cookie 同意（GDPR/ePrivacy）

- 单源 `lib/consent.ts`：分类 necessary/preferences/analytics；localStorage 主存 + cookie 镜像；TTL 12 个月；`openCookieSettings()` 事件驱动设置对话框。
- 宿主组件挂根 layout：首访 banner + 设置对话框 + 页脚撤回入口。
- **门控纪律**：任何新增持久化存储（cookie/localStorage）必须先归入 consent 分类并在文档登记；偏好类 cookie 仅在同意后写入。
- 法务三件套：`/terms` `/cookies` `/privacy`。

## 7. 工具站自身 SEO（以身作则）

根布局 `generateMetadata` + OG/Twitter、`robots.ts`（/api/ 禁止）、`sitemap.ts`、JSON-LD 按需补充、favicon.svg、`<html lang>` 随 locale。每页审计见 `checklists/seo-geo-per-page.md` 与 `docs/07-seo-geo.md`。
