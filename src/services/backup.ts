import { deriveRecord } from "../lib/attendance";
import type { AttendanceRecord, PayrollRules } from "../lib/types";
import type { RecordsRepository } from "../repositories/records";
import type { RulesRepository } from "../repositories/rules";
import type { BackupImport } from "../schemas";
import { getRules, saveRules } from "./rules";

export interface BackupData {
  rules: PayrollRules;
  records: Record<string, AttendanceRecord>;
}

export interface ImportSummary {
  rulesImported: boolean;
  imported: number;
  skipped: number;
}

/** 导出当前用户的全部数据（与旧版本地备份格式一致） */
export async function exportBackup(
  rulesRepo: RulesRepository,
  recordsRepo: RecordsRepository,
  userId: string,
): Promise<BackupData> {
  const [rules, list] = await Promise.all([
    getRules(rulesRepo, userId),
    recordsRepo.listByUser(userId),
  ]);
  const records: Record<string, AttendanceRecord> = {};
  for (const record of list) records[record.date] = record;
  return { rules, records };
}

/**
 * 导入备份（也用于旧版 localStorage JSON 迁移）：
 * 1. 若带规则，先保存规则；
 * 2. 派生字段按最新规则重算，保证与规则一致；
 * 3. 同一天冲突时保留 updatedAt 较新的记录；
 * 4. 所有写入只作用于当前 userId。
 */
export async function importBackup(
  rulesRepo: RulesRepository,
  recordsRepo: RecordsRepository,
  userId: string,
  payload: BackupImport,
): Promise<ImportSummary> {
  let rules: PayrollRules;
  let rulesImported = false;
  if (payload.rules) {
    rules = await saveRules(rulesRepo, userId, payload.rules);
    rulesImported = true;
  } else {
    rules = await getRules(rulesRepo, userId);
  }

  const existing = await recordsRepo.listByUser(userId);
  const existingByDate = new Map(existing.map((r) => [r.date, r]));

  let imported = 0;
  let skipped = 0;
  for (const [key, raw] of Object.entries(payload.records ?? {})) {
    const date = raw.date ?? key;
    const incomingUpdatedAt = raw.updatedAt ?? "";
    const current = existingByDate.get(date);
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
    await recordsRepo.upsert(userId, {
      ...derived,
      updatedAt: incomingUpdatedAt || derived.updatedAt,
    });
    imported += 1;
  }

  return { rulesImported, imported, skipped };
}
