import { serve } from "@hono/node-server";
import { createApp } from "./app";
import { createBetterAuth } from "./auth/better-auth";
import { readConfig } from "./config";
import { createNodeDatabase } from "./db/node";

/**
 * Node.js 入口：本地开发 / 自托管部署使用（pnpm dev:api）。
 * 迁移到 Docker / Nginx 时直接运行该入口即可；生产默认使用 worker.ts。
 */
const config = readConfig(process.env);
const database = createNodeDatabase(config.databaseUrl);
const auth = createBetterAuth({
  db: database.db,
  secret: config.betterAuthSecret,
  baseURL: config.betterAuthUrl,
  trustedOrigins: config.frontendOrigins,
  allowedSignupEmails: config.signupAllowedEmails,
});
const app = createApp({
  db: database.db,
  auth,
  frontendOrigins: config.frontendOrigins,
  adminEmails: config.adminEmails,
});

serve({ fetch: app.fetch, port: config.port }, (info) => {
  console.log(`API 已启动：http://localhost:${info.port}`);
});
