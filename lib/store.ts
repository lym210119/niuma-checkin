import type {
  AttendanceRecord,
  AttendanceStatus,
  DayType,
  PayrollRules,
} from "./types";
import { defaultRules } from "./defaults";
import { deriveRecord } from "./attendance";

/**
 * 纯前端单机版数据层：数据保存在浏览器 localStorage。
 * 键名带版本号，便于后续结构升级。读取时做结构校验与清洗，
 * 避免旧版本 / 损坏数据导致渲染崩溃。
 */

const RULES_KEY = "niuma.rules.v1";
const RECORDS_KEY = "niuma.records.v1";

const VALID_STATUS: AttendanceStatus[] = [
  "normal",
  "late",
  "early_leave",
  "absent",
  "rest",
  "holiday",
];

const VALID_DAY_TYPE: DayType[] = ["workday", "weekend", "holiday"];

function readRaw(key: string): unknown {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function write(key: string, data: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // 存储不可用（隐私模式 / 容量满）时静默失败，不抛到界面层
  }
}

function asNumber(value: unknown, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/** 清洗单条记录，结构非法时返回 null */
function sanitizeRecord(raw: unknown, key: string): AttendanceRecord | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const date = typeof r.date === "string" && r.date.trim() ? r.date : key;
  if (typeof date !== "string" || !date.trim()) return null;

  const status = (VALID_STATUS as string[]).includes(String(r.status))
    ? (r.status as AttendanceStatus)
    : "normal";
  const dayType = (VALID_DAY_TYPE as string[]).includes(String(r.dayType))
    ? (r.dayType as DayType)
    : "workday";
  const overtimeType =
    r.overtimeType === "weekend" || r.overtimeType === "holiday"
      ? r.overtimeType
      : r.overtimeType === "weekday"
        ? "weekday"
        : null;

  return {
    date,
    checkIn: typeof r.checkIn === "string" && r.checkIn ? r.checkIn : null,
    checkOut: typeof r.checkOut === "string" && r.checkOut ? r.checkOut : null,
    status,
    dayType,
    note: typeof r.note === "string" ? r.note : "",
    regularHours: asNumber(r.regularHours, 0),
    overtimeHours: asNumber(r.overtimeHours, 0),
    overtimeType,
    updatedAt: typeof r.updatedAt === "string" ? r.updatedAt : "",
  };
}

/** 读取薪资 / 考勤规则（与默认值合并，缺失字段回填默认） */
export function getRules(): PayrollRules {
  const parsed = readRaw(RULES_KEY);
  const merged = { ...defaultRules };
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    Object.assign(merged, parsed);
  }
  // 数值字段兜底，防止损坏规则出现 NaN / undefined
  return {
    ...merged,
    monthlyBaseSalary: asNumber(merged.monthlyBaseSalary, defaultRules.monthlyBaseSalary),
    standardWorkdays: asNumber(merged.standardWorkdays, defaultRules.standardWorkdays),
    standardHoursPerDay: asNumber(merged.standardHoursPerDay, defaultRules.standardHoursPerDay),
    lateGraceMinutes: asNumber(merged.lateGraceMinutes, defaultRules.lateGraceMinutes),
    overtimeWeekdayRate: asNumber(merged.overtimeWeekdayRate, defaultRules.overtimeWeekdayRate),
    overtimeWeekendRate: asNumber(merged.overtimeWeekendRate, defaultRules.overtimeWeekendRate),
    overtimeHolidayRate: asNumber(merged.overtimeHolidayRate, defaultRules.overtimeHolidayRate),
    lateDeductionPerTime: asNumber(merged.lateDeductionPerTime, defaultRules.lateDeductionPerTime),
    absentDeductionPerDay: asNumber(merged.absentDeductionPerDay, defaultRules.absentDeductionPerDay),
    fullAttendanceBonus: asNumber(merged.fullAttendanceBonus, defaultRules.fullAttendanceBonus),
    fixedDeduction: asNumber(merged.fixedDeduction, defaultRules.fixedDeduction),
    holidays: Array.isArray(merged.holidays)
      ? merged.holidays.filter((h): h is string => typeof h === "string")
      : [],
    currency: typeof merged.currency === "string" && merged.currency ? merged.currency : "¥",
  };
}

/** 保存规则 */
export function saveRules(rules: PayrollRules): void {
  write(RULES_KEY, rules);
}

/** 读取全部打卡记录（清洗后按日期索引） */
export function getAllRecords(): Record<string, AttendanceRecord> {
  const parsed = readRaw(RECORDS_KEY);
  const out: Record<string, AttendanceRecord> = {};
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    for (const [key, value] of Object.entries(
      parsed as Record<string, unknown>,
    )) {
      const rec = sanitizeRecord(value, key);
      if (rec) out[rec.date] = rec;
    }
  }
  return out;
}

/** 全量保存打卡记录 */
export function saveAllRecords(records: Record<string, AttendanceRecord>): void {
  write(RECORDS_KEY, records);
}

/** 读取单日记录 */
export function getRecord(date: string): AttendanceRecord | null {
  return getAllRecords()[date] ?? null;
}

/** 新增 / 更新单日记录 */
export function upsertRecord(record: AttendanceRecord): void {
  const all = getAllRecords();
  all[record.date] = record;
  saveAllRecords(all);
}

/** 删除单日记录 */
export function deleteRecord(date: string): void {
  const all = getAllRecords();
  delete all[date];
  saveAllRecords(all);
}

/** 由表单输入推导并落库单日记录，返回最新记录 */
export function saveRecordFromInput(input: {
  date: string;
  checkIn?: string | null;
  checkOut?: string | null;
  note?: string;
}): AttendanceRecord {
  const record = deriveRecord(input, getRules());
  upsertRecord(record);
  return record;
}

/** 导出全部数据（用于备份） */
export function exportData(): { rules: PayrollRules; records: Record<string, AttendanceRecord> } {
  return { rules: getRules(), records: getAllRecords() };
}

/** 从备份 JSON 导入数据 */
export function importData(json: string): void {
  const data = JSON.parse(json) as {
    rules?: Partial<PayrollRules>;
    records?: Record<string, AttendanceRecord>;
  };
  if (data.rules) saveRules({ ...defaultRules, ...data.rules });
  if (data.records) saveAllRecords(data.records);
}

/** 清除全部本地数据（异常恢复用） */
export function clearAllData(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(RULES_KEY);
    window.localStorage.removeItem(RECORDS_KEY);
  } catch {
    // 忽略
  }
}
