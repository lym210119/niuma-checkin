import { createApp } from "./app";
import { createBetterAuth } from "./auth/better-auth";
import { readConfig, type AppEnvVars } from "./config";
import { createNeonHttpDatabase } from "./db/neon";

export type WorkerEnv = Required<Omit<AppEnvVars, "PORT">>;

/**
 * Cloudflare Workers 入口：`export default` 对象，无 workerd 专有 API。
 * 迁移到 Node 时改用 src/server.ts 即可，业务代码不变。
 */
export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const config = readConfig(env);
    const database = createNeonHttpDatabase(config.databaseUrl);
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
    return app.fetch(request, env);
  },
};
