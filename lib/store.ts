import { readJson, writeJson } from "./db";
import { defaultRules } from "./defaults";
import type { AttendanceRecord, PayrollRules } from "./types";

const SETTINGS_FILE = "settings.json";
const ATTENDANCE_FILE = "attendance.json";

/** 读取薪资 / 考勤规则 */
export function getRules(): PayrollRules {
  return readJson<PayrollRules>(SETTINGS_FILE, defaultRules);
}

/** 保存规则 */
export function saveRules(rules: PayrollRules): void {
  writeJson(SETTINGS_FILE, rules);
}

/** 读取全部打卡记录（按日期索引） */
export function getAllRecords(): Record<string, AttendanceRecord> {
  return readJson<Record<string, AttendanceRecord>>(ATTENDANCE_FILE, {});
}

/** 全量保存打卡记录 */
export function saveAllRecords(records: Record<string, AttendanceRecord>): void {
  writeJson(ATTENDANCE_FILE, records);
}

/** 读取单日记录 */
export function getRecord(date: string): AttendanceRecord | null {
  const all = getAllRecords();
  return all[date] ?? null;
}

/**  upsert 单日记录 */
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
