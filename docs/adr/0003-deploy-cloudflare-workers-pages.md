# ADR-003：部署使用 Cloudflare Workers + Pages

## 状态
已采纳（2026-12-28）

## 背景
前期需要在免费层部署后端与静态前端，后期可迁移到 Docker / Nginx。

## 决策
- 后端：Cloudflare Workers 入口 `src/worker.ts`（`export default { fetch }`），用 `wrangler.toml` 声明；配置非密钥变量，密钥用 `wrangler secret put` 设置。
- 前端：Vite 构建为纯静态产物 `dist/frontend`，部署到 Cloudflare Pages，`_redirects` 处理 SPA 刷新。
- Hono 应用 `src/app.ts` 保持运行时无关；Node 入口 `src/server.ts` 使用 `@hono/node-server`，业务代码不调用 `workerd` 专有 API。
- 不使用 Durable Objects、KV、D1 等专有原语。

## 免费层边界与锁定风险
- Workers 免费层有每日请求数与 CPU 时间限制（个人使用量很小）；Pages 每月构建次数有限；单次请求内不进行批量计算。
- 对象存储暂未使用；以后需要时通过 `StorageAdapter` 接入 R2（S3 兼容 API）并补写 ADR。

## 迁移路径
1. 用 `src/server.ts` 运行后端（Docker / Coolify / Nginx 均可）。
2. 把 `dist/frontend` 静态文件交给任意 CDN / Nginx。
3. 环境变量清单：`DATABASE_URL`、`BETTER_AUTH_SECRET`、`BETTER_AUTH_URL`、`FRONTEND_ORIGIN`，无平台隐式注入依赖。
