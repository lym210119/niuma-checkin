# AGENTS.md — 全栈开发架构规范（2026）

本文件是仓库对 AI coding agent 的顶层约束。AI 在生成、重构、选型、部署配置时，以本文件为最高优先级。

> 根文件保持精简，只放跨模块硬约束。模块特有规则放在各目录的 `AGENTS.md` 中，就近覆盖。

## 1. 项目身份

- **语言**：TypeScript（strict）
- **后端**：Hono 5+，多运行时（Cloudflare Workers / Node.js / Bun）
- **数据库**：Neon PostgreSQL（Lakebase），标准 Postgres
- **ORM**：Drizzle ORM 0.45+（当前 0.45.x），迁移文件为纯 SQL
- **认证**：Better Auth 1.6+，自托管 session，用户表在自有 Postgres
- **前端**：Vite + React 或 Astro，静态构建
- **部署**：前期 Cloudflare Workers / Pages 免费层，后期 Docker / Coolify / Nginx
- **对象存储**：R2 前期，经 S3 兼容 adapter 封装
- **校验与测试**：Zod + Vitest

## 2. 永久红线

| 编号 | 禁止 | 原因 |
|---|---|---|
| RED-01 | 默认使用 Cloudflare D1 作为主数据库 | D1 仅存活于 Workers，迁出需换库+换连接方式 |
| RED-02 | 把 Supabase Auth / RLS 作为核心认证授权 | 迁出自托管时 RLS 失效，存在 IDOR 风险 |
| RED-03 | 深度依赖 Vercel ISR / Server Actions / 专有缓存 | 自托管时缓存层需重建 |
| RED-04 | 在业务代码中直接调用 `workerd` 专有 API | 破坏运行时无关性 |
| RED-05 | 使用 Durable Objects 除非明确要求 | 迁移周期以周计 |
| RED-06 | 新增托管服务不写 ADR | 锁定风险不可追踪 |
| RED-07 | 提交密钥、连接串、token | 安全红线 |

**规则是提示层，强制层在 CI、分支保护和执行沙箱。** AGENTS.md 不替代权限控制。

## 3. 运行时与框架约束

1. Hono 入口必须保持运行时无关：
   - Workers：`export default app`
   - Node.js：`@hono/node-server`
   - 不直接 import `cloudflare:workers` 或 `workerd` 模块；平台专有 API 经条件导入或 adapter 隔离
2. 业务逻辑写在 `src/services/` 和 Hono 路由层，不写进前端框架的 Server Actions。
3. 所有数据库访问经 Drizzle schema + repository/service 层，路由中禁止拼 SQL。
4. 外部托管服务必须经 adapter 接口：
   - `StorageAdapter`：R2 / S3
   - `AuthAdapter`：Better Auth / 自建 session
   - `DatabaseAdapter`：Neon / 自托管 Postgres
5. 环境变量集中管理，`.env.example` 必须与代码同步。

## 4. 数据库与认证

- **默认 Neon PostgreSQL**。Free 层限额：**100 projects，100 CU-hours/project/月，1 GB 存储/project，5 GB 出口/project**；计算空闲 5 分钟后 scale to zero，但不暂停项目。
- D1 仅允许隔离在 `demo/` 或独立分支，**不得作为主数据库**。
- 迁移文件放在 `src/db/migrations`，**纯 SQL，只增不改**。schema 变更必须同时生成迁移。
- **认证用 Better Auth**（`better-auth@1.6+`，ESM-only），需要 Drizzle 或 Kysely 作为底层。用户表、session 表在自有 Postgres，可通过 `pg_dump` 迁移。
- 授权在 service 层显式检查，**不把 RLS 作为唯一安全防线**。
- 若用户明确要求 Supabase，只当“纯 Postgres 托管”使用；**不以 `auth.users` 作为用户主表**。

## 5. 部署与存储

- 前期 Cloudflare Workers / Pages 免费层。**不生成 Vercel 专有配置**。
- 前端必须是静态构建产物，可脱离 Pages 部署到 Nginx / S3 + CDN。
- R2 必须经 **S3 兼容 API** 访问，封装为 `StorageAdapter`；迁移时只换 endpoint。
- 后期迁移目标：
  - Hono：`workerd` → `@hono/node-server`
  - 数据库：Neon → 自托管 Postgres / RDS
  - 存储：R2 → S3
  - 前端：Pages → Nginx / S3 + CDN

## 6. 修改边界（AI 只读/禁止修改）

| 路径 | 规则 |
|---|---|
| `docs/adr/` | 只读；新增 ADR 需人类确认 |
| `.github/workflows/` | 只读；CI 变更需人工审查 |
| `src/db/migrations/` | 只允许新增文件，不允许修改已提交迁移 |
| `infra/`、`*.tf` | 只读；基础设施变更单独 PR |
| `generated/` | 禁止修改 |

## 7. 验证门禁（生成代码后必须运行）

没有验证，约束等于没写。提交前依次通过：

```bash
pnpm typecheck        # TypeScript strict，无错误
pnpm lint             # 无新增警告
pnpm test             # 核心业务逻辑测试通过
pnpm db:migrate:check # 迁移文件有序且无冲突（schema 变更仍需人工核对并新增迁移）
pnpm build            # 前端静态产物；Hono 入口在 Workers 和 Node 两个目标下均可构建
```

**Review Checklist**：

- [ ] 未触碰红线模块（RED-01 ~ RED-07）
- [ ] 新增依赖已说明用途与锁定风险
- [ ] 数据库变更附带迁移 SQL
- [ ] 新增环境变量已更新 `.env.example`
- [ ] 外部服务经 adapter 访问
- [ ] 核心逻辑有对应 Vitest 测试

## 8. 免费层边界

AI 不得假设免费层无限：

- Neon Free：100 CU-hours/project/月，1 GB 存储/project，5 GB 出口/project
- Cloudflare Workers：请求数与 CPU 时间有上限
- R2：存储与操作次数有上限
- Pages：每月构建次数有限
- **不生成依赖付费 API 的功能**，除非用户明确同意

接近上限时，必须提示用户并给出迁移建议。

## 9. 迁移触发与检查

触发条件：免费层接近上限 / 需要 SLA 或商业合规 / 团队 >10 人 / 需要私有部署 / 平台政策变化。

检查清单：

1. Hono 可经 `@hono/node-server` 启动
2. 数据库可 `pg_dump` 导出并恢复到自托管 Postgres
3. 认证 session 和用户表不依赖第三方数据平面
4. 对象存储经 S3 兼容 adapter，可切换 endpoint
5. 前端静态产物可脱离 Pages 部署
6. 环境变量清单完整，无平台隐式注入依赖

## 10. 模块规则路由

根文件保持精简，只放全局硬约束，模块细则路由到各目录子文件：

| 目录 | 子 AGENTS.md 负责 |
|---|---|
| `src/db/` | Drizzle schema、migration 约定、Neon 连接 |
| `src/auth/` | Better Auth 配置、session/cookie 规则 |
| `src/services/` | 业务逻辑分层、授权检查位置 |
| `frontend/` | 静态构建约束、不依赖平台缓存 |
| `src/storage/` | StorageAdapter 接口、R2/S3 实现边界 |

子文件只写**该模块特有的非显而易见约束**；根文件已有的全局红线不在子文件中重复。

## 11. 不确定时的默认决策

- 标准 Postgres，不选平台专有数据库
- 自托管认证，不选托管 Auth 数据平面
- 多运行时框架，不选单平台框架
- S3 兼容存储，不选专有存储原语
- 静态前端，不选依赖平台缓存的 SSR 专有能力
- 可迁移性优先；偏离本文件必须在回复中标注锁定风险与迁移路径
