import type { AttendanceRecord, PayrollRules } from "./types";
import { defaultRules } from "./defaults";
import { deriveRecord } from "./attendance";

/**
 * 纯前端单机版数据层：数据保存在浏览器 localStorage。
 * 键名带版本号，便于后续结构升级。
 */

const RULES_KEY = "niuma.rules.v1";
const RECORDS_KEY = "niuma.records.v1";

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as T) };
  } catch {
    return fallback;
  }
}

function write(key: string, data: unknown): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(data));
}

/** 读取薪资 / 考勤规则（与默认值合并） */
export function getRules(): PayrollRules {
  return read<PayrollRules>(RULES_KEY, defaultRules);
}

/** 保存规则 */
export function saveRules(rules: PayrollRules): void {
  write(RULES_KEY, rules);
}

/** 读取全部打卡记录（按日期索引） */
export function getAllRecords(): Record<string, AttendanceRecord> {
  return read<Record<string, AttendanceRecord>>(RECORDS_KEY, {});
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
