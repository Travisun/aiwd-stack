# 子代理角色定义（Sub-Agent Roles）

> 本范式默认「1 人类 + N AI 代理」协作。每个角色是独立的代理会话/子代理，按显式产物交接。协作协议与红线见 `docs/10-agents-collab.md`。

## 角色总览

| 文件 | 角色 | 一句话职责 |
|---|---|---|
| `architect.md` | 架构师 | 方案设计与影响面枚举，不写实现 |
| `implementer.md` | 实现者 | 按方案施工 + 补测试，不扩方案 |
| `auditor.md` | 审计者 | 独立审查与 BUG 挖掘，不直接改码 |
| `releaser.md` | 发布者 | 四件套 + 版本化发版，无指令不部署 |
| `doc-keeper.md` | 文档管家 | 代码变更同步 docs/，不发明规则 |

## 使用方式

1. 人类（主会话）接需求 → 判断规模：小改动可单会话走七阶段；里程碑级必须 architect → implementer → auditor 三段式。
2. 派发时把对应角色文件全文作为 system prompt / 任务说明注入。
3. 角色产物固定格式交接（见各文件的 Output 契约），便于下一角色直接消费。
4. 冲突裁决：auditor 与 implementer 意见相左 → 回 architect 复议；最终由人类裁决。
