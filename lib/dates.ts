/** 日期与时间工具（按本地时区处理） */

export function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** Date -> YYYY-MM-DD */
export function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayKey(): string {
  return toDateKey(new Date());
}

/** 当前月份 YYYY-MM */
export function currentMonthKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

/** YYYY-MM-DD -> YYYY-MM */
export function monthKeyOf(dateKey: string): string {
  return dateKey.slice(0, 7);
}

/** HH:mm -> 分钟数 */
export function minutesOf(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** 列出某月全部日期 YYYY-MM-DD */
export function listDaysInMonth(month: string): string[] {
  const [y, m] = month.split("-").map(Number);
  const dim = new Date(y, m, 0).getDate();
  return Array.from({ length: dim }, (_, i) => `${month}-${pad(i + 1)}`);
}

/** 判断日期类型：工作日 / 周末 / 法定节假日 */
export function getDayType(
  dateKey: string,
  holidays: string[],
): "workday" | "weekend" | "holiday" {
  if (holidays.includes(dateKey)) return "holiday";
  const d = new Date(`${dateKey}T00:00:00`);
  const wd = d.getDay();
  return wd === 0 || wd === 6 ? "weekend" : "workday";
}

/** 当前时间 HH:mm */
export function nowHHmm(): string {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 月份下拉用：当前月及之前共 12 个月 */
export function recentMonths(count = 12): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`);
  }
  return out;
}

/** 保留 1 位小数 */
export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/** 保留 2 位小数 */
export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
