import { deriveRecord } from "@shared/attendance";
import { mergeBackup } from "@shared/backup-merge";
import { monthKeyOf } from "@shared/dates";
import { defaultRules } from "@shared/defaults";
import {
  cloneRules,
  LOCAL_STORAGE_KEYS,
  parseBackupPayload,
  readStoredRecords,
  readStoredRules,
  type StorageLike,
} from "@shared/local-sync";
import { summarize } from "@shared/payroll";
import type { AttendanceRecord, PayrollRules } from "@shared/types";
import type { DataProvider, ImportResult } from "./provider";

export { LOCAL_STORAGE_KEYS };
export type { StorageLike };

function resolveStorage(storage?: StorageLike): StorageLike {
  return storage ?? window.localStorage;
}

/**
 * 数据接口的本地存储实现（免注册本地模式）：
 * - 规则与记录存在 localStorage，键名见 LOCAL_STORAGE_KEYS；
 * - 状态 / 工时 / 薪资用与后端相同的 @shared 纯函数推导；
 * - storage 可注入，便于测试。
 */
export function createLocalProvider(storage?: StorageLike): DataProvider {
  const getStorage = (): StorageLike => resolveStorage(storage);

  function readRules(): PayrollRules {
    return readStoredRules(getStorage()) ?? cloneRules(defaultRules);
  }

  function readRecords(): AttendanceRecord[] {
    return readStoredRecords(getStorage());
  }

  function writeRules(rules: PayrollRules): void {
    const storage = getStorage();
    storage.setItem(LOCAL_STORAGE_KEYS.rules, JSON.stringify(rules));
    storage.setItem(LOCAL_STORAGE_KEYS.rulesUpdatedAt, new Date().toISOString());
  }

  function writeRecords(records: AttendanceRecord[]): void {
    getStorage().setItem(LOCAL_STORAGE_KEYS.records, JSON.stringify(records));
  }

  const provider: DataProvider = {
    async getRules() {
      return readRules();
    },

    async saveRules(rules) {
      const next = cloneRules(rules);
      writeRules(next);
      return cloneRules(next);
    },

    async listRecords(month) {
      const all = readRecords().sort((a, b) => a.date.localeCompare(b.date));
      return month ? all.filter((r) => monthKeyOf(r.date) === month) : all;
    },

    async listMonths() {
      const months = new Set(readRecords().map((r) => monthKeyOf(r.date)));
      return Array.from(months).sort();
    },

    async getRecord(date) {
      return readRecords().find((r) => r.date === date) ?? null;
    },

    async saveRecord(date, input) {
      const record = deriveRecord(
        {
          date,
          checkIn: input.checkIn,
          checkOut: input.checkOut,
          note: input.note,
        },
        readRules(),
      );
      const records = readRecords();
      const index = records.findIndex((r) => r.date === date);
      if (index >= 0) records[index] = record;
      else records.push(record);
      writeRecords(records);
      return record;
    },

    async deleteRecord(date) {
      writeRecords(readRecords().filter((r) => r.date !== date));
    },

    async getSalary(month) {
      return summarize(readRecords(), readRules(), month);
    },

    async exportBackup() {
      const records: Record<string, AttendanceRecord> = {};
      for (const record of readRecords()) records[record.date] = record;
      return { rules: readRules(), records };
    },

    async importBackup(payload: unknown): Promise<ImportResult> {
      const parsed = parseBackupPayload(payload);
      const result = mergeBackup(
        { rules: readRules(), records: readRecords() },
        parsed,
        new Date().toISOString(),
      );
      if (result.rulesImported) writeRules(result.rules);
      writeRecords(result.records);
      return {
        rulesImported: result.rulesImported,
        imported: result.imported,
        skipped: result.skipped,
      };
    },
  };

  return provider;
}
