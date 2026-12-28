# ADR-002：认证使用 Better Auth（自托管）

## 状态
已采纳（2026-12-28）

## 背景
需要支持多用户登录，且认证数据不能依赖第三方托管数据平面。

## 决策
- 使用 Better Auth 邮箱 + 密码登录，挂载在 `/api/auth/*`。
- 用户、会话、账号、验证表（`users`、`sessions`、`accounts`、`verifications`）存放在自有 Postgres。
- 通过 `AuthAdapter`（`src/auth/adapter.ts`）隔离认证实现，业务路由只调用 `getSession`。
- 业务授权在 service / repository 层显式按会话 `userId` 过滤，不依赖数据库 RLS。
- 前端使用 `better-auth/react` 客户端；跨站部署（Pages + Workers）在 HTTPS 下使用 `SameSite=None; Secure` cookie，并通过 `FRONTEND_ORIGIN` 配置 CORS 与 `trustedOrigins`。

## 免费层边界与锁定风险
- 无额外托管服务，无付费依赖。
- 锁定风险低：密码哈希、用户表、session 表都可用 `pg_dump` 迁移。

## 迁移路径
- 更换认证库或改为自建 session 时，实现新的 `AuthAdapter` 即可，路由与业务代码不变。
