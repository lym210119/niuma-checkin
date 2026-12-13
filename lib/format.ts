/** 金额格式化 */
export function fmtMoney(n: number, currency = "¥"): string {
  return `${currency}${n.toFixed(2)}`;
}

/** 工时格式化 */
export function fmtHours(n: number): string {
  return n.toFixed(1);
}
