# frontend 模块规则

- 只产出静态文件到 `dist/frontend`，不使用 SSR、Server Actions 或平台缓存。
- 复用后端纯函数经 `@shared/*` 别名指向 `src/lib`，不在前端另复制一份规则。
- 本地开发把 `/api` 代理到 `http://localhost:3000`；部署时由 `VITE_API_BASE_URL` 指定后端 origin。
- 只有 `VITE_*` 变量会打进浏览器产物，禁止放密钥。
- `src/auth/client.ts` 调 Better Auth；请求需带 cookie（`credentials: "include"`）。SPA 回退由 `frontend/public/_redirects` 处理。
