/** 金额格式化 */
export function fmtMoney(n: number, currency = "¥"): string {
  const sign = n < 0 ? "-" : "";
  return `${sign}${currency}${Math.abs(n).toFixed(2)}`;
}

/** 工时格式化 */
export function fmtHours(n: number): string {
  return n.toFixed(1);
}
