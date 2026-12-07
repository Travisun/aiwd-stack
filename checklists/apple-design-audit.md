# Apple Design UI 审计清单（ui-audit）

> UI 里程碑验收必走。静态扫描：`node scripts/audit-ui-apple.mjs src/`。走查矩阵：明暗两主题 × 中英两语 × 桌面/移动。

## Clarity（清晰）

| # | 检查项 | 级别 |
|---|---|---|
| C1 | 每屏一个主任务，主 CTA 视觉唯一 | fail: 双主 CTA |
| C2 | 数字展示统一 `tabular-nums-mono` | warn |
| C3 | 文案动词开头、无术语堆砌、i18n 键齐全（无硬编码文案） | warn |
| C4 | 状态色只消费 `--success/--warning/--destructive` token | fail: 硬编码状态色 |
| C5 | 信息层级靠字号/字重/留白，不靠彩色轰炸 | warn |

## Deference（遵从内容）

| # | 检查项 | 级别 |
|---|---|---|
| D1 | 卡片用 1px 细边框；仅浮层用 `--shadow-float` | warn: 滥用阴影 |
| D2 | 圆角只用 token 档位（--radius 四档映射） | warn |
| D3 | 装饰动效在 `prefers-reduced-motion` 下关停 | fail: 缺失 |
| D4 | 暗色模式逐 token 校验（非反色，对比度 ≥ WCAG AA） | fail: 硬编码颜色未走 token |
| D5 | 图标统一 stroke-width 与语义映射 | note |

## Depth（深度）

| # | 检查项 | 级别 |
|---|---|---|
| P1 | hover / focus-visible / active 三态齐备 | warn |
| P2 | 键盘焦点环可见；Tab 顺序符合视觉顺序 | warn |
| P3 | 过渡 ≤ 300ms、缓出曲线 | note |
| P4 | 空态 / 加载态 / 错误态三态齐备 | fail: 白屏等待 |
| P5 | 交互控件 aria 齐备（dialog 有 aria-modal、图标按钮有 aria-label） | warn |
| P6 | z 轴层级：页面 < 浮层 < 模态，无层级倒挂 | warn |

## 记分与处置

- fail → 阻断交付，回炉（docs/10 §3 七阶段）。
- warn → 限期整改清单（记录到任务）。
- note → 记录即可。

**走查纪律**：四象限（明/暗 × 中/英）× 桌面/移动截图留档于验收说明；只有自动化脚本全绿 + 走查无 fail 才算 UI 里程碑通过。
