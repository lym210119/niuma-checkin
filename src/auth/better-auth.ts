import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import type { AppDatabase } from "../db/adapter";
import * as schema from "../db/schema";
import type { AuthAdapter, SessionUser } from "./adapter";
import { isSignupEmailAllowed } from "./signup-policy";

export interface BetterAuthConfig {
  db: AppDatabase;
  secret: string;
  baseURL: string;
  trustedOrigins: string[];
  /** 允许注册的邮箱白名单；为空表示不限制，默认开放注册 */
  allowedSignupEmails: string[];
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
    // 注册白名单：在创建用户前拦截，未在白名单内的邮箱不落库。
    // 白名单为空时默认开放注册；配置了邮箱才启用白名单限制。已有用户登录不受影响。
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            if (!isSignupEmailAllowed(user.email, config.allowedSignupEmails)) {
              throw new APIError("FORBIDDEN", {
                code: "SIGNUP_NOT_ALLOWED",
                message: "该邮箱不在注册白名单内，暂不能注册",
              });
            }
          },
        },
      },
    },
    // 登录 / 注册限流。默认内存计数在 Workers 多 isolate 下只是尽力而为，
    // 防滥用以限流为主；公网 IP 级限流建议再配 Cloudflare WAF 速率限制规则。
    rateLimit: {
      enabled: true,
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 60, max: 10 },
        "/sign-up/email": { window: 60, max: 5 },
      },
    },
    advanced: {
      // Cloudflare 会覆盖为真实客户端 IP；Node 本地 / 反向代理回退到 x-forwarded-for
      ipAddress: {
        ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"],
      },
      ...(isHttps
        ? {
            defaultCookieAttributes: {
              sameSite: "none",
              secure: true,
              httpOnly: true,
              path: "/",
            },
          }
        : {}),
    },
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
