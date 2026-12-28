import type { AttendanceRecord, PayrollRules, PayrollSummary } from "@shared/types";

export interface RecordInputPayload {
  checkIn: string | null;
  checkOut: string | null;
  note: string;
}

export interface BackupPayload {
  rules: PayrollRules;
  records: Record<string, AttendanceRecord>;
}

export interface ImportResult {
  rulesImported: boolean;
  imported: number;
  skipped: number;
}

/**
 * 前端数据接口：页面只依赖这个接口。
 * - 未登录：createLocalProvider（浏览器本地存储）
 * - 已登录：createHttpProvider（后端 API）
 */
export interface DataProvider {
  getRules(): Promise<PayrollRules>;
  saveRules(rules: PayrollRules): Promise<PayrollRules>;
  listRecords(month?: string): Promise<AttendanceRecord[]>;
  listMonths(): Promise<string[]>;
  getRecord(date: string): Promise<AttendanceRecord | null>;
  saveRecord(date: string, input: RecordInputPayload): Promise<AttendanceRecord>;
  deleteRecord(date: string): Promise<void>;
  getSalary(month: string): Promise<PayrollSummary>;
  exportBackup(): Promise<BackupPayload>;
  importBackup(payload: unknown): Promise<ImportResult>;
}
