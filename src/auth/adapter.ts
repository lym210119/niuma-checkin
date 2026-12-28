/** 已登录用户的最小信息（来自会话） */
export interface SessionUser {
  id: string;
  email: string;
  name: string;
}

/**
 * 认证适配器接口。业务代码只依赖该接口；
 * 当前实现为 Better Auth（session 存自有 Postgres），以后可替换为自建 session。
 */
export interface AuthAdapter {
  /** 透传认证相关 HTTP 请求（挂载在 /api/auth/*） */
  handler(request: Request): Promise<Response>;
  /** 从请求 cookie / header 解析会话，未登录返回 null */
  getSession(request: Request): Promise<SessionUser | null>;
}
