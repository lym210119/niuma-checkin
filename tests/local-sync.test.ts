import { describe, expect, it } from "vitest";
import { deriveRecord } from "../src/lib/attendance";
import { defaultRules } from "../src/lib/defaults";
import {
  clearLocalSyncData,
  LOCAL_STORAGE_KEYS,
  readLocalSyncPayload,
  readStoredRulesUpdatedAt,
  type StorageLike,
} from "../src/lib/local-sync";

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

describe("登录后读取本机待合并数据（readLocalSyncPayload）", () => {
  it("本机没有任何数据时返回 null", () => {
    expect(readLocalSyncPayload(createMemoryStorage())).toBeNull();
  });

  it("只有记录、没有保存过规则时不带规则，避免默认规则覆盖云端规则", () => {
    const record = deriveRecord(
      { date: "2026-03-02", checkIn: "09:00", checkOut: "18:00", note: "正常" },
      defaultRules,
    );
    const storage = createMemoryStorage({
      [LOCAL_STORAGE_KEYS.records]: JSON.stringify([record]),
    });

    const payload = readLocalSyncPayload(storage);

    expect(payload).not.toBeNull();
    expect(payload?.rules).toBeUndefined();
    expect(payload?.records).toEqual({
      "2026-03-02": {
        date: "2026-03-02",
        checkIn: "09:00",
        checkOut: "18:00",
        note: "正常",
        updatedAt: record.updatedAt,
      },
    });
  });

  it("保存过规则和记录时一并带上，并保留记录的 updatedAt", () => {
    const rules = { ...defaultRules, monthlyBaseSalary: 12000, workStartTime: "10:00" };
    const record = {
      ...deriveRecord(
        { date: "2026-03-03", checkIn: "10:00", checkOut: "19:00", note: "" },
        rules,
      ),
      updatedAt: "2026-03-03T11:00:00.000Z",
    };
    const storage = createMemoryStorage({
      [LOCAL_STORAGE_KEYS.rules]: JSON.stringify(rules),
      [LOCAL_STORAGE_KEYS.records]: JSON.stringify([record]),
    });

    const payload = readLocalSyncPayload(storage);

    expect(payload?.rules).toEqual(rules);
    expect(payload?.rulesUpdatedAt).toBe("");
    expect(payload?.records?.["2026-03-03"]).toMatchObject({
      date: "2026-03-03",
      checkIn: "10:00",
      checkOut: "19:00",
      note: "",
      updatedAt: "2026-03-03T11:00:00.000Z",
    });
  });

  it("只保存过规则时只返回规则，并带规则更新时间", () => {
    const rules = { ...defaultRules, fullAttendanceBonus: 300 };
    const updatedAt = "2026-03-05T08:00:00.000Z";
    const storage = createMemoryStorage({
      [LOCAL_STORAGE_KEYS.rules]: JSON.stringify(rules),
      [LOCAL_STORAGE_KEYS.rulesUpdatedAt]: updatedAt,
    });

    const payload = readLocalSyncPayload(storage);

    expect(payload).toEqual({ rules, rulesUpdatedAt: updatedAt });
  });

  it("旧版本保存的规则没有更新时间时，用空串表示最旧，避免覆盖云端规则", () => {
    const rules = { ...defaultRules, fullAttendanceBonus: 300 };
    const storage = createMemoryStorage({
      [LOCAL_STORAGE_KEYS.rules]: JSON.stringify(rules),
    });

    const payload = readLocalSyncPayload(storage);

    expect(payload).toEqual({ rules, rulesUpdatedAt: "" });
  });

  it("规则更新时间无效时视为没有更新时间", () => {
    const rules = { ...defaultRules };
    const storage = createMemoryStorage({
      [LOCAL_STORAGE_KEYS.rules]: JSON.stringify(rules),
      [LOCAL_STORAGE_KEYS.rulesUpdatedAt]: "not-a-date",
    });

    expect(readStoredRulesUpdatedAt(storage)).toBeNull();
    expect(readLocalSyncPayload(storage)).toEqual({ rules, rulesUpdatedAt: "" });
  });

  it("合并成功后清空本机规则、更新时间和记录，再次登录不再重复合并", () => {
    const storage = createMemoryStorage({
      [LOCAL_STORAGE_KEYS.rules]: JSON.stringify(defaultRules),
      [LOCAL_STORAGE_KEYS.rulesUpdatedAt]: "2026-03-05T08:00:00.000Z",
      [LOCAL_STORAGE_KEYS.records]: "[]",
    });

    clearLocalSyncData(storage);

    expect(storage.getItem(LOCAL_STORAGE_KEYS.rules)).toBeNull();
    expect(storage.getItem(LOCAL_STORAGE_KEYS.rulesUpdatedAt)).toBeNull();
    expect(storage.getItem(LOCAL_STORAGE_KEYS.records)).toBeNull();
    expect(readLocalSyncPayload(storage)).toBeNull();
  });

  it("本地数据损坏时忽略坏数据：坏规则不带，坏记录条目跳过", () => {
    const valid = deriveRecord(
      { date: "2026-03-04", checkIn: "09:00", checkOut: "18:00", note: "" },
      defaultRules,
    );
    const storage = createMemoryStorage({
      [LOCAL_STORAGE_KEYS.rules]: "{not json",
      [LOCAL_STORAGE_KEYS.records]: JSON.stringify([valid, "bad", { noDate: true }, null]),
    });

    const payload = readLocalSyncPayload(storage);

    expect(payload?.rules).toBeUndefined();
    expect(Object.keys(payload?.records ?? {})).toEqual(["2026-03-04"]);
  });

  it("规则结构不完整（缺字段或类型不对）时视为无效，不合并到云端", () => {
    const storage = createMemoryStorage({
      [LOCAL_STORAGE_KEYS.rules]: JSON.stringify({ monthlyBaseSalary: "9000" }),
      [LOCAL_STORAGE_KEYS.records]: "[]",
    });

    expect(readLocalSyncPayload(storage)).toBeNull();
  });
});
