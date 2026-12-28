import { describe, expect, it } from "vitest";
import { mergeBackup, type BackupImportLike, type BackupMergeState } from "../src/lib/backup-merge";
import { deriveRecord } from "../src/lib/attendance";
import { defaultRules } from "../src/lib/defaults";
import type { AttendanceRecord, PayrollRules } from "../src/lib/types";

const NOW = "2026-03-10T12:00:00.000Z";

function makeRecord(date: string, checkIn: string | null, checkOut: string | null, rules: PayrollRules): AttendanceRecord {
  return deriveRecord({ date, checkIn, checkOut, note: "" }, rules);
}

describe("备份导入合并（纯函数）", () => {
  it("不带规则时沿用当前规则，只带输入字段的记录按规则重算", () => {
    const state: BackupMergeState = { rules: defaultRules, records: [] };
    const payload: BackupImportLike = {
      // 2026-03-02 是周一，09:00-18:00 在岗 9h，标准 8h → 1h 工作日加班
      records: { "2026-03-02": { checkIn: "09:00", checkOut: "18:00" } },
    };

    const result = mergeBackup(state, payload, NOW);

    expect(result.rulesImported).toBe(false);
    expect(result.rules).toBe(defaultRules);
    expect(result.imported).toBe(1);
    expect(result.skipped).toBe(0);
    expect(result.records).toHaveLength(1);
    expect(result.records[0]).toMatchObject({
      date: "2026-03-02",
      status: "normal",
      regularHours: 8,
      overtimeHours: 1,
      overtimeType: "weekday",
      updatedAt: NOW,
    });
  });

  it("带规则时导入规则，并按新规则重算记录", () => {
    const state: BackupMergeState = { rules: defaultRules, records: [] };
    const rules: PayrollRules = {
      ...defaultRules,
      workStartTime: "10:00",
      workEndTime: "19:00",
      standardHoursPerDay: 8,
    };
    const payload: BackupImportLike = {
      rules,
      // 09:30 早于新上班时间 10:00，不算迟到；19:00 下班
      records: { "2026-03-03": { checkIn: "09:30", checkOut: "19:00" } },
    };

    const result = mergeBackup(state, payload, NOW);

    expect(result.rulesImported).toBe(true);
    expect(result.rules).toEqual(rules);
    expect(result.records[0]).toMatchObject({
      date: "2026-03-03",
      status: "normal",
      regularHours: 8,
      overtimeHours: 1.5,
    });
  });

  it("同一天冲突时保留 updatedAt 较新的记录，旧记录计入 skipped", () => {
    const existing = {
      ...makeRecord("2026-03-02", "09:00", "18:00", defaultRules),
      updatedAt: "2026-03-02T12:00:00.000Z",
    };
    const state: BackupMergeState = { rules: defaultRules, records: [existing] };

    const older = mergeBackup(
      state,
      { records: { "2026-03-02": { checkIn: "09:00", checkOut: "20:00", updatedAt: "2026-03-01T00:00:00.000Z" } } },
      NOW,
    );
    expect(older.imported).toBe(0);
    expect(older.skipped).toBe(1);
    expect(older.records).toHaveLength(1);
    expect(older.records[0].checkOut).toBe("18:00");

    const newer = mergeBackup(
      state,
      { records: { "2026-03-02": { checkIn: "09:00", checkOut: "20:00", updatedAt: "2026-03-03T00:00:00.000Z" } } },
      NOW,
    );
    expect(newer.imported).toBe(1);
    expect(newer.skipped).toBe(0);
    expect(newer.records[0].checkOut).toBe("20:00");
    expect(newer.records[0].overtimeHours).toBe(3);
    expect(newer.records[0].updatedAt).toBe("2026-03-03T00:00:00.000Z");
  });

  it("导入记录缺 updatedAt 时：已存在的日期跳过，新日期用当前时间", () => {
    const existing = {
      ...makeRecord("2026-03-02", "09:00", "18:00", defaultRules),
      updatedAt: "2026-03-02T12:00:00.000Z",
    };
    const state: BackupMergeState = { rules: defaultRules, records: [existing] };

    const result = mergeBackup(
      state,
      {
        records: {
          "2026-03-02": { checkIn: "09:10", checkOut: "18:00" },
          "2026-03-04": { checkIn: "09:00", checkOut: "18:00" },
        },
      },
      NOW,
    );

    expect(result.imported).toBe(1);
    expect(result.skipped).toBe(1);
    expect(result.records.map((r) => r.date)).toEqual(["2026-03-02", "2026-03-04"]);
    expect(result.records[0].checkIn).toBe("09:00");
    expect(result.records[1].updatedAt).toBe(NOW);
  });

  it("没有任何记录时保留原记录，计数为 0", () => {
    const existing = makeRecord("2026-03-02", "09:00", "18:00", defaultRules);
    const state: BackupMergeState = { rules: defaultRules, records: [existing] };

    const result = mergeBackup(state, {}, NOW);

    expect(result.rulesImported).toBe(false);
    expect(result.imported).toBe(0);
    expect(result.skipped).toBe(0);
    expect(result.records).toEqual([existing]);
  });

  it("不修改传入的 state 与 payload", () => {
    const existing = makeRecord("2026-03-02", "09:00", "18:00", defaultRules);
    const state: BackupMergeState = { rules: defaultRules, records: [existing] };
    const payload: BackupImportLike = {
      records: { "2026-03-02": { checkIn: "10:00", checkOut: "18:00", updatedAt: "2026-03-09T00:00:00.000Z" } },
    };
    const stateSnapshot = JSON.stringify(state);
    const payloadSnapshot = JSON.stringify(payload);

    mergeBackup(state, payload, NOW);

    expect(JSON.stringify(state)).toBe(stateSnapshot);
    expect(JSON.stringify(payload)).toBe(payloadSnapshot);
  });
});
