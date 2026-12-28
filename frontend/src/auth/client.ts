import { createAuthClient } from "better-auth/react";
import { API_BASE } from "@/api/client";

/**
 * Better Auth 客户端：邮箱 + 密码登录 / 注册 / 退出。
 * baseURL 指向后端 origin，认证路由默认挂在 /api/auth/*。
 */
export const authClient = createAuthClient({
  baseURL: API_BASE || window.location.origin,
  fetchOptions: {
    credentials: "include",
  },
});
