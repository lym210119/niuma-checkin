/**
 * 注册白名单策略（纯函数，便于单测）。
 * - 白名单来自环境变量 SIGNUP_ALLOWED_EMAILS，逗号分隔，不区分大小写。
 * - 白名单为空表示不限制，默认开放注册；只有配置了邮箱时才按白名单拦截。
 * - 只影响新用户创建；已有用户的登录、会话不受影响。
 */
export function parseAllowedSignupEmails(raw: string | undefined | null): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  for (const item of raw.split(",")) {
    const email = item.trim().toLowerCase();
    if (email) seen.add(email);
  }
  return Array.from(seen);
}

export function isSignupEmailAllowed(email: string, allowedEmails: readonly string[]): boolean {
  // 未配置白名单：默认开放注册
  if (allowedEmails.length === 0) return true;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  return allowedEmails.some((allowed) => allowed.toLowerCase() === normalized);
}
