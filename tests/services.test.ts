import { describe, expect, it } from "vitest";
import { defaultRules } from "../src/lib/defaults";
import { exportBackup, importBackup } from "../src/services/backup";
import { getMonthlySalary } from "../src/services/payroll";
import { deleteRecord, listRecordsByMonth, saveRecordFromInput } from "../src/services/records";
import { getRules, saveRules } from "../src/services/rules";
import { createMemoryStore } from "./helpers";

describe("service 层", () => {
  it("未保存规则时返回默认规则", async () => {
    const { rulesRepo } = createMemoryStore();
    const rules = await getRules(rulesRepo, "user-a");
    expect(rules).toEqual(defaultRules);
  });

  it("保存并重新读取规则", async () => {
    const { rulesRepo } = createMemoryStore();
    const saved = await saveRules(rulesRepo, "user-a", { ...defaultRules, monthlyBaseSalary: 12000 });
    expect(saved.monthlyBaseSalary).toBe(12000);
    expect((await getRules(rulesRepo, "user-a")).monthlyBaseSalary).toBe(12000);
  });

  it("打卡按当前规则推导，且不同用户的数据互相隔离", async () => {
    const { rulesRepo, recordsRepo } = createMemoryStore();

    const a = await saveRecordFromInput(recordsRepo, rulesRepo, "user-a", {
      date: "2026-01-05",
      checkIn: "09:00",
      checkOut: "19:00",
    });
    expect(a.overtimeHours).toBe(2);

    await saveRecordFromInput(recordsRepo, rulesRepo, "user-b", {
      date: "2026-01-05",
      checkIn: "09:00",
      checkOut: "18:00",
    });

    const listA = await listRecordsByMonth(recordsRepo, "user-a", "2026-01");
    const listB = await listRecordsByMonth(recordsRepo, "user-b", "2026-01");
    expect(listA).toHaveLength(1);
    expect(listB).toHaveLength(1);
    expect(listA[0].overtimeHours).toBe(2);
    // 09:00-18:00 在岗 9h，超出标准 8h 的部分算 1h 工作日加班
    expect(listB[0].overtimeHours).toBe(1);

    await deleteRecord(recordsRepo, "user-a", "2026-01-05");
    expect(await listRecordsByMonth(recordsRepo, "user-a", "2026-01")).toHaveLength(0);
    expect(await listRecordsByMonth(recordsRepo, "user-b", "2026-01")).toHaveLength(1);
  });

  it("月度薪资按当前用户的规则与记录计算", async () => {
    const { rulesRepo, recordsRepo } = createMemoryStore();
    await saveRules(rulesRepo, "user-a", { ...defaultRules, monthlyBaseSalary: 21750 });
    await saveRecordFromInput(recordsRepo, rulesRepo, "user-a", {
      date: "2026-01-05",
      checkIn: "09:00",
      checkOut: "18:00",
    });
    const summary = await getMonthlySalary(recordsRepo, rulesRepo, "user-a", "2026-01");
    expect(summary.rates.dayRate).toBe(1000);
    expect(summary.hours.regular).toBe(8);
  });

  it("导入旧版备份：重算派生字段，冲突时保留较新记录", async () => {
    const { rulesRepo, recordsRepo } = createMemoryStore();

    // 旧备份：status / 工时字段故意写错，验证服务端重算
    const result = await importBackup(rulesRepo, recordsRepo, "user-a", {
      rules: { ...defaultRules, workStartTime: "09:00", lateGraceMinutes: 0 },
      records: {
        "2026-01-05": {
          date: "2026-01-05",
          checkIn: "09:30",
          checkOut: "19:00",
          note: "旧数据",
          updatedAt: "2026-01-05T10:00:00.000Z",
        },
        "2026-01-03": {
          date: "2026-01-03",
          checkIn: "10:00",
          checkOut: "16:00",
          updatedAt: "2026-01-03T10:00:00.000Z",
        },
      },
    });
    expect(result).toEqual({ rulesImported: true, imported: 2, skipped: 0 });

    const imported = await recordsRepo.findByDate("user-a", "2026-01-05");
    expect(imported?.status).toBe("late");
    expect(imported?.regularHours).toBe(8);
    expect(imported?.overtimeHours).toBe(1.5);
    expect(imported?.overtimeType).toBe("weekday");

    const weekend = await recordsRepo.findByDate("user-a", "2026-01-03");
    expect(weekend?.overtimeType).toBe("weekend");
    expect(weekend?.overtimeHours).toBe(6);

    // 再导入一份较旧的记录，应跳过；较新的应覆盖
    const again = await importBackup(rulesRepo, recordsRepo, "user-a", {
      records: {
        "2026-01-05": {
          date: "2026-01-05",
          checkIn: "09:00",
          checkOut: "18:00",
          updatedAt: "2026-01-04T00:00:00.000Z",
        },
        "2026-01-06": {
          date: "2026-01-06",
          checkIn: "09:00",
          checkOut: "18:00",
          updatedAt: "2026-01-06T10:00:00.000Z",
        },
      },
    });
    expect(again).toEqual({ rulesImported: false, imported: 1, skipped: 1 });
    // 较旧记录未覆盖原数据
    expect((await recordsRepo.findByDate("user-a", "2026-01-05"))?.checkIn).toBe("09:30");
  });

  it("登录合并规则：云端没有规则时导入本机规则（即使本机时间很旧）", async () => {
    const { rulesRepo, recordsRepo } = createMemoryStore();
    const localRules = { ...defaultRules, monthlyBaseSalary: 12000 };

    const result = await importBackup(rulesRepo, recordsRepo, "user-a", {
      rules: localRules,
      rulesUpdatedAt: "2000-01-01T00:00:00.000Z",
    });

    expect(result.rulesImported).toBe(true);
    expect((await getRules(rulesRepo, "user-a")).monthlyBaseSalary).toBe(12000);
  });

  it("登录合并规则：本机规则时间不晚于云端时不导入，保留云端规则", async () => {
    const { rulesRepo, recordsRepo } = createMemoryStore();
    await saveRules(rulesRepo, "user-a", { ...defaultRules, monthlyBaseSalary: 9000 });
    const cloudRules = await getRules(rulesRepo, "user-a");
    const localRules = { ...defaultRules, monthlyBaseSalary: 12000 };

    for (const rulesUpdatedAt of ["2000-01-01T00:00:00.000Z", "", "not-a-date"]) {
      const result = await importBackup(rulesRepo, recordsRepo, "user-a", {
        rules: localRules,
        rulesUpdatedAt,
      });
      expect(result.rulesImported).toBe(false);
      expect(await getRules(rulesRepo, "user-a")).toEqual(cloudRules);
    }
  });

  it("登录合并规则：本机规则时间确实更晚时导入并覆盖云端规则", async () => {
    const { rulesRepo, recordsRepo } = createMemoryStore();
    await saveRules(rulesRepo, "user-a", { ...defaultRules, monthlyBaseSalary: 9000 });
    const localRules = { ...defaultRules, monthlyBaseSalary: 12000 };

    const result = await importBackup(rulesRepo, recordsRepo, "user-a", {
      rules: localRules,
      rulesUpdatedAt: "2999-01-01T00:00:00.000Z",
    });

    expect(result.rulesImported).toBe(true);
    expect((await getRules(rulesRepo, "user-a")).monthlyBaseSalary).toBe(12000);
  });

  it("不导入本机规则时，新记录按云端规则重算", async () => {
    const { rulesRepo, recordsRepo } = createMemoryStore();
    await saveRules(rulesRepo, "user-a", {
      ...defaultRules,
      monthlyBaseSalary: 9000,
      workStartTime: "10:00",
      workEndTime: "19:00",
      standardHoursPerDay: 8,
    });

    const result = await importBackup(rulesRepo, recordsRepo, "user-a", {
      rules: { ...defaultRules, workStartTime: "09:00", workEndTime: "18:00" },
      rulesUpdatedAt: "2000-01-01T00:00:00.000Z",
      records: {
        "2026-03-03": {
          date: "2026-03-03",
          checkIn: "09:30",
          checkOut: "19:00",
          updatedAt: "2026-03-03T11:00:00.000Z",
        },
      },
    });

    expect(result).toEqual({ rulesImported: false, imported: 1, skipped: 0 });
    // 云端规则上班时间 10:00，09:30 不算迟到
    expect((await recordsRepo.findByDate("user-a", "2026-03-03"))?.status).toBe("normal");
  });

  it("手动导入备份不带 rulesUpdatedAt 时仍导入备份里的规则", async () => {
    const { rulesRepo, recordsRepo } = createMemoryStore();
    await saveRules(rulesRepo, "user-a", { ...defaultRules, monthlyBaseSalary: 9000 });

    const result = await importBackup(rulesRepo, recordsRepo, "user-a", {
      rules: { ...defaultRules, monthlyBaseSalary: 8000 },
    });

    expect(result.rulesImported).toBe(true);
    expect((await getRules(rulesRepo, "user-a")).monthlyBaseSalary).toBe(8000);
  });

  it("导出备份包含当前用户的规则与记录", async () => {
    const { rulesRepo, recordsRepo } = createMemoryStore();
    await saveRules(rulesRepo, "user-a", { ...defaultRules, monthlyBaseSalary: 8000 });
    await saveRecordFromInput(recordsRepo, rulesRepo, "user-a", {
      date: "2026-01-05",
      checkIn: "09:00",
      checkOut: "18:00",
    });
    const backup = await exportBackup(rulesRepo, recordsRepo, "user-a");
    expect(backup.rules.monthlyBaseSalary).toBe(8000);
    expect(Object.keys(backup.records)).toEqual(["2026-01-05"]);
  });
});
