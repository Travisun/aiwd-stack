# 02 · 数据库规范（database）

> 改 schema / 迁移前必读。Drizzle ORM + PostgreSQL。

## 1. 单源纪律

- **全部表定义集中在 `src/db/schema.ts`**，禁止散落多文件（表多了再拆 `schema/` 目录，但导入仍汇聚到 `schema.ts`）。
- 每列必须写注释：业务语义 + 设计动机（尤其是「为什么不用别的方案」）。
- 枚举值用 pg enum 或 TS 联合类型单源定义，禁止魔法字符串散落。

## 2. 迁移纪律

```bash
pnpm db:generate   # drizzle-kit 生成迁移文件
pnpm db:migrate    # 执行迁移（上线前必须实核）
pnpm db:studio     # 可视化检查
```

- 迁移 journal 的 `when` 字段禁止手改。
- 破坏性变更（删列/改类型）必须两段式：先加新列双写 → 切读 → 下个版本删旧列。
- 迁移文件一旦合入 main 禁止修改，只能新增。
- 上线清单必含 `pnpm db:migrate`（deploy 一键流程已内置 migrate one-shot 容器）。

## 3. 连接池三防线（db/index.ts 模板）

1. **上限**：`PGPOOL_MAX`（默认 10），估算公式：进程数 × (pool + queue 并发) < PG `max_connections`。
2. **超时**：connectionTimeoutMillis 显式设置，故障时快速失败而非挂死。
3. **回环绑定**：应用端口只绑 127.0.0.1，DB 端口不出宿主机（compose 语义）。

## 4. 查询纪律

- 取数收口 `lib/<domain>/queries.ts`（`import "server-only"`），API 与 RSC 页面共用同一取数层——禁止路由层直接拼 SQL。
- 聚合查询显式 `columns` 白名单，禁止 `select *` 进 DTO。
- 单事务写多表（结果 + 聚合表），保证原子性。
- 高频计数/排行榜走聚合表（写入时维护），不实时 COUNT 大表。

## 5. 隐私与安全

- 不存明文 IP / PII：限流 key 用 `sha256(bucket|ip)`。
- 定期惰性清理：过期行低概率（2%）随机触发清理，避免定时任务风暴。
- JSONB 列演进安全：DTO 用 `z.looseObject`，未知字段保留不强删。

## 6. 备份

- 生产库必须有备份策略（最简：`pg_dump` cron + 异地对象存储，如 R2）。
- 备份脚本进 `scripts/`，恢复步骤写进 `docs/deploy.md`，没验证过恢复的备份等于没有备份。
