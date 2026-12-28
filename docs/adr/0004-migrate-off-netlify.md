# ADR-004：从 Netlify 迁出

## 状态
已采纳（2026-12-28）

## 背景
旧版是 Next.js 纯前端静态导出，托管在 Netlify（`netlify.toml` 提供缓存头），数据存浏览器 localStorage。AGENTS.md 要求不依赖 Vercel / Netlify 专有配置，前端部署到 Cloudflare Pages。

## 决策
- 删除 `netlify.toml`、`next.config.ts`、Next.js `app/` 目录与 `next` 依赖。
- 前端改为 Vite + React 静态构建，部署到 Cloudflare Pages；缓存策略由 Pages 默认行为提供，不写平台专有头配置。
- 数据从 localStorage 迁到 Postgres：新站点在「规则设置」页提供「导入备份 / 旧版数据」，直接导入旧站点导出的 JSON（`{ rules, records }`），服务端校验后按当前用户写入并重算派生字段。

## 锁定风险与迁移路径
- Pages 仅用于静态分发，`dist/frontend` 可原样部署到任意 Nginx / S3 + CDN。
- 旧 Netlify 站点可保留一个版本供用户导出备份，之后下线。
