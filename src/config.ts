import { parseAllowedSignupEmails } from "./auth/signup-policy";

/**
 * 环境变量集中管理。禁止在代码中硬编码密钥或连接串。
 * Cloudflare Workers 从 env 绑定读取；Node 从 process.env 读取。
 */
export interface AppConfig {
  databaseUrl: string;
  betterAuthSecret: string;
  /** Better Auth 服务地址（后端对外 origin，例如 https://api.example.com） */
  betterAuthUrl: string;
  /** 前端 origin 列表，用于 CORS 与 Better Auth trustedOrigins */
  frontendOrigins: string[];
  /** 允许注册的邮箱白名单；为空表示不限制，默认开放注册 */
  signupAllowedEmails: string[];
  /** 可导出预约名单的管理员邮箱（小写）；为空表示无人可导出 */
  adminEmails: string[];
  /** Node 服务端口（Workers 入口不使用） */
  port: number;
}

export interface AppEnvVars {
  DATABASE_URL?: string;
  BETTER_AUTH_SECRET?: string;
  BETTER_AUTH_URL?: string;
  FRONTEND_ORIGIN?: string;
  SIGNUP_ALLOWED_EMAILS?: string;
  ADMIN_EMAILS?: string;
  PORT?: string;
}

export function readConfig(env: AppEnvVars): AppConfig {
  const missing = (
    ["DATABASE_URL", "BETTER_AUTH_SECRET", "BETTER_AUTH_URL", "FRONTEND_ORIGIN"] as const
  ).filter((key) => !env[key]);
  if (missing.length > 0) {
    throw new Error(`缺少环境变量：${missing.join(", ")}`);
  }
  const frontendOrigins = env
    .FRONTEND_ORIGIN!.split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);
  if (frontendOrigins.length === 0) {
    throw new Error("缺少环境变量：FRONTEND_ORIGIN");
  }
  return {
    databaseUrl: env.DATABASE_URL!,
    betterAuthSecret: env.BETTER_AUTH_SECRET!,
    betterAuthUrl: env.BETTER_AUTH_URL!.replace(/\/$/, ""),
    frontendOrigins,
    signupAllowedEmails: parseAllowedSignupEmails(env.SIGNUP_ALLOWED_EMAILS),
    adminEmails: (env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
    port: Number(env.PORT ?? 3000),
  };
}
