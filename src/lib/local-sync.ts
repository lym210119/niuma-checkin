import type { BackupImportLike, BackupRecordInput } from "./backup-merge";
import { defaultRules } from "./defaults";
import type { AttendanceRecord, PayrollRules } from "./types";

/** 本地存储键名；带版本号，便于以后升级数据结构 */
export const LOCAL_STORAGE_KEYS = {
  rules: "niuma.local.rules.v1",
  rulesUpdatedAt: "niuma.local.rulesUpdatedAt.v1",
  records: "niuma.local.records.v1",
} as const;

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function cloneRules(rules: PayrollRules): PayrollRules {
  return { ...rules, holidays: [...rules.holidays] };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isPayrollRules(value: unknown): value is PayrollRules {
  if (!isObject(value)) return false;
  if (!Array.isArray(value.holidays) || !value.holidays.every((d) => typeof d === "string")) {
    return false;
  }
  for (const [key, sample] of Object.entries(defaultRules)) {
    if (key === "holidays") continue;
    if (typeof value[key] !== typeof sample) return false;
  }
  return true;
}

function readJson<T>(storage: StorageLike, key: string, fallback: T): T {
  const raw = storage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    // 本地数据损坏时不覆盖，回到默认值
    return fallback;
  }
}

/** 读取本机保存的规则；从未保存过返回 null */
export function readStoredRules(storage: StorageLike): PayrollRules | null {
  const stored = readJson<unknown>(storage, LOCAL_STORAGE_KEYS.rules, null);
  return isPayrollRules(stored) ? cloneRules(stored) : null;
}

/** 读取本机规则的更新时间；旧版本没有记录或值无效时返回 null */
export function readStoredRulesUpdatedAt(storage: StorageLike): string | null {
  const raw = storage.getItem(LOCAL_STORAGE_KEYS.rulesUpdatedAt)?.trim();
  if (!raw) return null;
  return Number.isFinite(Date.parse(raw)) ? raw : null;
}

/** 清空本机已合并的数据，避免下次登录重复合并 */
export function clearLocalSyncData(storage: StorageLike): void {
  storage.removeItem(LOCAL_STORAGE_KEYS.rules);
  storage.removeItem(LOCAL_STORAGE_KEYS.rulesUpdatedAt);
  storage.removeItem(LOCAL_STORAGE_KEYS.records);
}

export function readStoredRecords(storage: StorageLike): AttendanceRecord[] {
  const stored = readJson<unknown>(storage, LOCAL_STORAGE_KEYS.records, []);
  if (!Array.isArray(stored)) return [];
  return stored.filter(
    (item): item is AttendanceRecord => isObject(item) && typeof item.date === "string",
  );
}

/**
 * 读取本机已有数据，供登录后合并到云端；本机没有任何数据时返回 null。
 * 只带用户改过的规则，避免默认规则覆盖云端已有规则。
 */
export function readLocalSyncPayload(storage: StorageLike): BackupImportLike | null {
  const rules = readStoredRules(storage);
  const records = readStoredRecords(storage);
  if (!rules && records.length === 0) return null;
  const payload: BackupImportLike = {};
  if (rules) {
    payload.rules = rules;
    // 旧版本地规则没有时间戳，用空串表示最旧，避免覆盖云端已有规则
    payload.rulesUpdatedAt = readStoredRulesUpdatedAt(storage) ?? "";
  }
  if (records.length > 0) {
    const map: Record<string, BackupRecordInput> = {};
    for (const record of records) {
      map[record.date] = {
        date: record.date,
        checkIn: record.checkIn,
        checkOut: record.checkOut,
        note: record.note,
        updatedAt: record.updatedAt,
      };
    }
    payload.records = map;
  }
  return payload;
}

/** 校验本地导入的 JSON（旧版备份格式 { rules, records }）；不合法时抛出可读错误 */
export function parseBackupPayload(value: unknown): BackupImportLike {
  if (!isObject(value)) throw new Error("备份文件格式不正确");
  const payload: BackupImportLike = {};
  if ("rules" in value && value.rules !== undefined) {
    if (!isPayrollRules(value.rules)) throw new Error("备份文件里的规则格式不正确");
    payload.rules = value.rules;
  }
  if ("records" in value && value.records !== undefined) {
    if (!isObject(value.records)) throw new Error("备份文件里的考勤记录格式不正确");
    const records: Record<string, BackupRecordInput> = {};
    for (const [key, raw] of Object.entries(value.records)) {
      if (!isObject(raw)) throw new Error("备份文件里的考勤记录格式不正确");
      const item: BackupRecordInput = {};
      if (raw.date !== undefined) {
        if (typeof raw.date !== "string") throw new Error("备份文件里的考勤记录格式不正确");
        item.date = raw.date;
      }
      for (const field of ["checkIn", "checkOut"] as const) {
        const v = raw[field];
        if (v !== undefined && v !== null && typeof v !== "string") {
          throw new Error("备份文件里的考勤记录格式不正确");
        }
        item[field] = v ?? null;
      }
      if (raw.note !== undefined) {
        if (typeof raw.note !== "string") throw new Error("备份文件里的考勤记录格式不正确");
        item.note = raw.note;
      }
      if (raw.updatedAt !== undefined) {
        if (typeof raw.updatedAt !== "string") throw new Error("备份文件里的考勤记录格式不正确");
        item.updatedAt = raw.updatedAt;
      }
      records[key] = item;
    }
    payload.records = records;
  }
  return payload;
}
