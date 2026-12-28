# ADR-001：数据库使用 Neon PostgreSQL

## 状态
已采纳（2026-12-28）

## 背景
系统需要多用户持久化考勤记录与薪资规则，数据量小但要求免费、可迁移、不锁定。

## 决策
- 生产使用 Neon PostgreSQL 免费层，通过标准连接串 `DATABASE_URL` 访问。
- ORM 用 Drizzle，迁移文件为纯 SQL（`src/db/migrations/0001_init.sql`），可复用于任意标准 Postgres。
- 本地开发用 `docker-compose.yml` 启动 Postgres，Node 入口使用 `pg` 驱动；Workers 入口使用 `@neondatabase/serverless` HTTP 驱动。
- 数据库访问封装在 `DatabaseAdapter`（`src/db/adapter.ts`）与 repository 层，路由不拼 SQL。

## 免费层边界与锁定风险
- Neon 免费层约 1GB 存储，不因空闲暂停；对本应用（每人每月约 31 条记录）足够。
- 锁定风险低：表结构是标准 Postgres，无 Neon 专有扩展；仅 Workers 入口依赖 Neon 的 HTTP 驱动。

## 迁移路径
1. `pg_dump` 导出数据，恢复到自托管 Postgres / RDS。
2. 使用 `src/db/node.ts` 的 `createNodeDatabase` 替换 `src/db/neon.ts`。
3. 环境变量仍是 `DATABASE_URL`，其余代码不变。
