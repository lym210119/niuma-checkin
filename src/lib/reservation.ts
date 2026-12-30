/** 预约联系方式：邮箱或手机号，前后端共用校验与规范化 */

/** 去空格；邮箱转小写，手机号去掉空格和连字符 */
export function normalizeContact(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.includes("@")) return trimmed.toLowerCase();
  return trimmed.replace(/[\s-]/g, "");
}

/** 是否为有效的邮箱或手机号（7-15 位数字，可带 + 前缀） */
export function isValidContact(contact: string): boolean {
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) return true;
  return /^\+?\d{7,15}$/.test(contact);
}
