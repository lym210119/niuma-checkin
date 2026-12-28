# src/db 模块规则

- 表名统一用复数（`users`、`sessions`、`accounts`、`verifications`、`payroll_rules`、`attendance_records`），Better Auth 的 `drizzleAdapter` 必须做同名映射。
- 业务表按 `user_id` 隔离；`attendance_records` 用 `(user_id, date)` 唯一索引，`payroll_rules.user_id` 唯一。
- 迁移在 `src/db/migrations/`，纯 SQL、只增不改；`schema.ts` 变更必须同时新增迁移并更新 `meta/_journal.json`。`pnpm db:migrate:check` 只查迁移顺序与冲突，不比对 schema 与 SQL 是否漂移。
- 数据库访问只通过 `createNodeDatabase`（Node，`pg`）或 `createNeonHttpDatabase`（Workers，neon-http）；业务代码只依赖 `DatabaseAdapter` / `AppDatabase`，不直接引用驱动。
- 时间戳用 `timestamptz`，金额和工时用 `numeric`（`mode: "number"`），不要改回浮点。
