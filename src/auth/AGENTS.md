# src/auth 模块规则

- 业务代码只依赖 `AuthAdapter` 接口；`BetterAuth` 只是当前实现。
- 用户、会话、账号、验证表在自有 Postgres，经 `drizzleAdapter` 映射到 `src/db/schema.ts` 的表，不接入托管 Auth 数据平面。
- 仅邮箱 + 密码登录。`trustedOrigins` 只放 `FRONTEND_ORIGIN`。
- 后端 origin 为 HTTPS 时（前后端跨站部署），会话 cookie 必须为 `SameSite=None; Secure; HttpOnly; Path=/`；本地 HTTP 不加。
- 会话中间件放行 `/api/auth/*`；其余 `/api/*` 未登录返回 401。`userId` 只能取自会话，不能从请求参数或 body 读取。
- 新用户注册默认开放；配置了 `SIGNUP_ALLOWED_EMAILS` 白名单时，由 `databaseHooks.user.create.before` 只放行白名单邮箱；白名单留空不拦截任何邮箱。登录与注册接口启用 Better Auth 限流（内存计数，Workers 下仅尽力而为）。
