# 11 · Apple Design UI 审计（ui-audit）

> UI 里程碑验收前必读。审计清单见 `checklists/apple-design-audit.md`，自动化脚本 `scripts/audit-ui-apple.mjs`。

## 1. 为什么是 Apple Design

Apple HIG 的核心主张与全栈产品的质量基线高度重合：**清晰（Clarity）、遵从（Deference）、深度（Depth）**。本范式的 UI 审计以此为骨架，落成可执行的前端检查项。

## 2. 三大支柱 → 前端落地

### Clarity（清晰）
- 每屏一个主任务；主 CTA 视觉唯一。
- 文案是 UI 的一部分：动词开头、不堆术语；数字用 `tabular-nums-mono` 等宽展示。
- 信息层级靠字号/字重/留白表达，不靠彩色高亮轰炸。
- 状态色单源（--success/--warning/--destructive），语义一致。

### Deference（遵从内容）
- UI 让位于内容：卡片靠 1px 细边框而非重阴影；浮层才用 `--shadow-float`。
- 装饰（点阵/光斑/渐变）克制、可关停（`prefers-reduced-motion`）。
- 暗色模式不是反色：独立的 oklch token 套，逐 token 校验对比度。
- 图标统一 stroke-width，语义统一（同一动作永远同一图标）。

### Depth（深度）
- 层级用 z 轴表达：页面 < 浮层 < 模态；过渡动效 ≤ 300ms、缓出曲线。
- 触达反馈：hover/focus/active 三态齐备；键盘焦点环可见。
- 空态/加载态/错误态三态齐备（禁止白屏等待）。

## 3. 审计执行

1. **自动化**：`node scripts/audit-ui-apple.mjs <src-dir>`——静态扫描 token 硬编码色值、缺 aria、reduced-motion 缺失、非 token 圆角/阴影等反模式。
2. **人工走查**：对照 `checklists/apple-design-audit.md`，明暗两主题 × 中英两语 × 桌面/移动四象限走查关键页面。
3. **分级**：fail（阻断交付）/ warn（限期整改）/ note（记录即可）。
4. UI 审计未过 → 回 docs/10 §3 七阶段第 2 步，禁止打补丁式改样式。
