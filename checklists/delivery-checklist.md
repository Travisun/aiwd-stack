# 交付验收清单（delivery-checklist）

> 「发布」级交付必走。逐项核对后才可宣布完成；失败如实报告。

## 1. 构建四件套

- [ ] `pnpm lint` 绿
- [ ] `pnpm tsc --noEmit` 绿
- [ ] `pnpm test` 绿（评分/解析器改动有对应用例）
- [ ] `pnpm build` 绿
- [ ] 构建产物审计（docs/08 §4）：prerender-manifest 无 env/DB 依赖路由被静态化；运行时 bundle（.js 非 .map）无 localhost 残留；`.env.production` 已按正式域名配置

## 2. 红线回评（AGENTS.md 红线 8）

- [ ] 影响面枚举完成：API 出入参 / zod 契约 / 组件消费点 / 词典键 / 文档逐一核对
- [ ] 注册表类改动同批次完成：实现 + 词典键 + 守卫测试 + 文档
- [ ] 版本化资产改动已递增版本号常量
- [ ] 队列改动 send/work 双向核对、expireInSeconds 显式

## 3. 安全自查（docs/06 §5）

- [ ] 新增出站请求过 guard + pinned DNS
- [ ] 新增输入过 Zod + 规范化
- [ ] 新增端点有限流与同源校验
- [ ] 无明文 PII / IP；新存储归入 consent 分类

## 4. 页面审计

- [ ] 涉及页面跑 `scripts/audit-seo-geo.mjs`，无 fail
- [ ] UI 里程碑：`scripts/audit-ui-apple.mjs` 全绿 + 四象限走查无 fail

## 5. 实机验收（docs/09 §3 三问）

- [ ] dev server 实测页面 200
- [ ] 数据正确渲染（对照 DB 实际行）
- [ ] 明暗 × 中英四象限正常

## 6. 提交与发版

- [ ] 任务边界 commit（详细中文备注，一个里程碑一个 commit）
- [ ] 受影响 docs/ 同批次更新
- [ ] （发布）版本候选已确认 → annotated tag 文案即发布审计日志 → 四件套全绿后方可部署
- [ ] （发布）部署后健康探针通过 `{"status":"ok","checks":{"db":"ok"}}`
