import { describe, expect, it } from "vitest";
import { deriveRecord } from "../src/lib/attendance";
import { defaultRules } from "../src/lib/defaults";
import { summarize } from "../src/lib/payroll";
import type { PayrollRules } from "../src/lib/types";

const rules: PayrollRules = {
  ...defaultRules,
  monthlyBaseSalary: 10000,
  standardWorkdays: 21.75,
  standardHoursPerDay: 8,
  lateDeductionPerTime: 20,
  absentDeductionPerDay: 0,
  fullAttendanceBonus: 300,
  fixedDeduction: 1000,
  holidays: ["2026-01-01"],
};

describe("summarize 月度薪资核算", () => {
  it("无迟到早退缺勤时发放全勤奖，并按时薪计算加班费", () => {
    const records = [
      deriveRecord({ date: "2026-01-05", checkIn: "09:00", checkOut: "20:00" }, rules), // 工作日加班 3h
      deriveRecord({ date: "2026-01-06", checkIn: "09:00", checkOut: "18:00" }, rules), // 正常 8h
      deriveRecord({ date: "2026-01-03", checkIn: "10:00", checkOut: "16:00" }, rules), // 周末加班 6h
      deriveRecord({ date: "2026-01-01", checkIn: "09:00", checkOut: "12:00" }, rules), // 节假日加班 3h
    ];
    const summary = summarize(records, rules, "2026-01");

    expect(summary.headcount.presentDays).toBe(4);
    expect(summary.hours.regular).toBe(16);
    // 工作日 09:00-20:00 加班 3h，09:00-18:00 在岗 9h，超出标准 8h 的部分加班 1h
    expect(summary.hours.weekdayOvertime).toBe(4);
    expect(summary.hours.weekendOvertime).toBe(6);
    expect(summary.hours.holidayOvertime).toBe(3);

    // 时薪 = 10000 / (21.75 * 8) ≈ 57.47；日薪 = 10000 / 21.75 ≈ 459.77
    expect(summary.rates.hourlyRate).toBe(57.47);
    expect(summary.rates.dayRate).toBe(459.77);

    // 加班费 = 57.47 * (4*1.5 + 6*2 + 3*3) = 57.47 * 27 ≈ 1551.69
    expect(summary.breakdown.overtimePay).toBe(1551.69);
    expect(summary.breakdown.fullAttendanceBonus).toBe(300);
    expect(summary.breakdown.absentDeduction).toBe(0);
    expect(summary.breakdown.grossPay).toBe(11851.69);
    expect(summary.breakdown.netPay).toBe(10851.69);
  });

  it("缺勤按日薪扣款（未配置每日扣款时），且不发全勤奖", () => {
    const records = [
      deriveRecord({ date: "2026-01-05", checkIn: "09:00", checkOut: "18:00" }, rules),
      deriveRecord({ date: "2026-01-06" }, rules), // 缺勤
    ];
    const summary = summarize(records, rules, "2026-01");

    expect(summary.headcount.absentDays).toBe(1);
    expect(summary.breakdown.absentDeduction).toBe(459.77);
    expect(summary.breakdown.fullAttendanceBonus).toBe(0);
    expect(summary.headcount.presentDays).toBe(1);
  });

  it("迟到和早退按次扣款，不重复计早退", () => {
    const records = [
      deriveRecord({ date: "2026-01-05", checkIn: "09:30", checkOut: "18:00" }, rules), // 迟到
      deriveRecord({ date: "2026-01-06", checkIn: "09:10", checkOut: "17:00" }, rules), // 迟到且早退，按迟到计
      deriveRecord({ date: "2026-01-07", checkIn: "09:00", checkOut: "17:00" }, rules), // 早退
    ];
    const summary = summarize(records, rules, "2026-01");

    expect(summary.headcount.lateCount).toBe(2);
    expect(summary.headcount.earlyLeaveCount).toBe(1);
    expect(summary.breakdown.attendanceDeduction).toBe(60);
    expect(summary.breakdown.fullAttendanceBonus).toBe(0);
  });

  it("只统计指定月份的记录", () => {
    const records = [
      deriveRecord({ date: "2026-01-05", checkIn: "09:00", checkOut: "18:00" }, rules),
      deriveRecord({ date: "2026-02-02", checkIn: "09:00", checkOut: "18:00" }, rules),
    ];
    const summary = summarize(records, rules, "2026-02");
    expect(summary.month).toBe("2026-02");
    expect(summary.hours.regular).toBe(8);
    expect(summary.headcount.presentDays).toBe(1);
  });

  it("配置固定缺勤扣款时优先使用配置值", () => {
    const custom = { ...rules, absentDeductionPerDay: 500 };
    const records = [deriveRecord({ date: "2026-01-05" }, custom)];
    const summary = summarize(records, custom, "2026-01");
    expect(summary.breakdown.absentDeduction).toBe(500);
  });
});
