import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import type { AppDatabase } from "../db/adapter";
import * as schema from "../db/schema";
import type { AuthAdapter, SessionUser } from "./adapter";

export interface BetterAuthConfig {
  db: AppDatabase;
  secret: string;
  baseURL: string;
  trustedOrigins: string[];
}

/**
 * Better Auth 实现：邮箱 + 密码登录，session / 用户 / 账号表全部在自有 Postgres。
 * 不依赖第三方托管 Auth 数据平面，可通过 pg_dump 迁移。
 */
export function createBetterAuth(config: BetterAuthConfig): AuthAdapter {
  // 前端部署在 Pages、后端在 Workers 时属于跨站请求，HTTPS 下需要 SameSite=None 才能携带会话 cookie
  const isHttps = config.baseURL.startsWith("https://");
  const auth = betterAuth({
    database: drizzleAdapter(config.db, {
      provider: "pg",
      schema: {
        user: schema.users,
        session: schema.sessions,
        account: schema.accounts,
        verification: schema.verifications,
      },
    }),
    secret: config.secret,
    baseURL: config.baseURL,
    trustedOrigins: config.trustedOrigins,
    emailAndPassword: {
      enabled: true,
    },
    advanced: isHttps
      ? {
          defaultCookieAttributes: {
            sameSite: "none",
            secure: true,
            httpOnly: true,
            path: "/",
          },
        }
      : undefined,
  });

  return {
    handler: (request) => auth.handler(request),
    getSession: async (request): Promise<SessionUser | null> => {
      const result = await auth.api.getSession({ headers: request.headers });
      if (!result?.user) return null;
      return {
        id: result.user.id,
        email: result.user.email,
        name: result.user.name,
      };
    },
  };
}
