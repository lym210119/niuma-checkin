import { deriveRecord } from "./attendance";
import type { AttendanceRecord, PayrollRules } from "./types";

/** 备份导入输入：兼容旧版 localStorage 备份，records 允许只带输入字段，派生字段在这里重算 */
export interface BackupRecordInput {
  date?: string;
  checkIn?: string | null;
  checkOut?: string | null;
  note?: string;
  updatedAt?: string;
}

export interface BackupImportLike {
  rules?: PayrollRules;
  /** 本机规则的更新时间；登录合并时用于判断是否比云端规则更新 */
  rulesUpdatedAt?: string;
  records?: Record<string, BackupRecordInput>;
}

export interface BackupMergeState {
  rules: PayrollRules;
  records: readonly AttendanceRecord[];
}

export interface BackupMergeResult {
  rules: PayrollRules;
  records: AttendanceRecord[];
  rulesImported: boolean;
  imported: number;
  skipped: number;
}

/**
 * 纯函数：把导入的备份合并进当前数据（口径与后端 services/backup.ts 一致）：
 * 1. 备份带规则时替换当前规则；
 * 2. 派生字段按生效规则重算；
 * 3. 同一天冲突时保留 updatedAt 较新的记录；导入记录缺 updatedAt 视为较旧；
 * 4. 新记录缺 updatedAt 时用 now 作为时间。
 * 不修改传入的 state 与 payload。
 */
export function mergeBackup(
  state: BackupMergeState,
  payload: BackupImportLike,
  now: string = new Date().toISOString(),
): BackupMergeResult {
  const rulesImported = payload.rules != null;
  const rules = payload.rules ?? state.rules;
  const merged = new Map<string, AttendanceRecord>();
  for (const record of state.records) merged.set(record.date, record);

  let imported = 0;
  let skipped = 0;
  for (const [key, raw] of Object.entries(payload.records ?? {})) {
    const date = raw.date ?? key;
    const incomingUpdatedAt = raw.updatedAt ?? "";
    const current = merged.get(date);
    if (current && (!incomingUpdatedAt || current.updatedAt >= incomingUpdatedAt)) {
      skipped += 1;
      continue;
    }
    const derived = deriveRecord(
      {
        date,
        checkIn: raw.checkIn ?? null,
        checkOut: raw.checkOut ?? null,
        note: raw.note ?? "",
      },
      rules,
    );
    merged.set(date, {
      ...derived,
      updatedAt: incomingUpdatedAt || now,
    });
    imported += 1;
  }

  return {
    rules,
    records: Array.from(merged.values()).sort((a, b) => a.date.localeCompare(b.date)),
    rulesImported,
    imported,
    skipped,
  };
}
