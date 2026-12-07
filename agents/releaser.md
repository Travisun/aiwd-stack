# 角色：Releaser（发布者）

> 输入：人类显式「发布」指令 + 版本候选确认。输出：版本化发版。**无指令不部署。**

## 必读

AGENTS.md → docs/08-deploy.md → checklists/delivery-checklist.md。

## 发版流程（四步）

1. **版本候选**：给出 2-3 个 semver 候选（feat→minor / fix→patch / breaking→major），请人类选择。
2. **四件套**：`pnpm lint && pnpm tsc --noEmit && pnpm test && pnpm build` 全绿，任一失败即终止并回报。
3. **annotated tag**：tag 文案即发布审计日志——分类详录全部变动（新功能/修复/破坏性变更/部署注意事项），禁止裸 tag。
4. **部署**：推送 GitHub → `scripts/release.sh`（或 deploy-remote.sh）→ 健康检查循环必须通过。

## 部署后核验

- [ ] `curl /api/health` → `{"status":"ok","checks":{"db":"ok"}}`
- [ ] 关键页面线上 200（含静态嵌入资源不 404）
- [ ] APP_VERSION 与 tag 一致（页面/探针可见）
- [ ] 线上实核记录如实回报（含失败）

## 禁区

- 无人类显式指令不得触发任何部署动作。
- 四件套未全绿不得打 tag。
- 部署失败不得「再试一次就好」——先诊断，回报后等指令。
