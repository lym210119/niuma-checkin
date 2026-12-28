import type { SessionUser } from "./auth/adapter";

/** Hono 请求上下文变量：登录中间件写入 user，路由从 c.get("user") 读取 */
export type AppEnv = {
  Variables: {
    user: SessionUser;
  };
};
