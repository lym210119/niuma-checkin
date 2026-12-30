import { describe, expect, it } from "vitest";
import { deriveRecord } from "../src/lib/attendance";
import { defaultRules } from "../src/lib/defaults";
import { estimateDayPay, summarize } from "../src/lib/payroll";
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

describe("estimateDayPay 今日收入估算", () => {
  it("未打卡时为 0", () => {
    expect(estimateDayPay(null, rules, "12:00")).toBe(0);
  });

  it("工作日按当前工时和加班倍率估算", () => {
    const record = deriveRecord({ date: "2026-01-05", checkIn: "09:00" }, rules);
    // 时薪 57.47；13:00 已工作 4 小时
    expect(estimateDayPay(record, rules, "13:00")).toBe(229.88);
    // 18:00 已工作 9 小时：8 小时正常 + 1 小时按 1.5 倍加班
    expect(estimateDayPay(record, rules, "18:00")).toBe(545.97);
  });

  it("工作日迟到立即扣款，上班中不预扣早退", () => {
    const late = deriveRecord({ date: "2026-01-05", checkIn: "09:30" }, rules);
    // 2.5 小时收入 143.68，迟到扣 20
    expect(estimateDayPay(late, rules, "12:00")).toBe(123.68);
    const onTime = deriveRecord({ date: "2026-01-05", checkIn: "09:00" }, rules);
    // 17:00 仍在上班，不提前按早退扣款
    expect(estimateDayPay(onTime, rules, "17:00")).toBe(459.76);
  });

  it("周末和节假日按各自倍率估算", () => {
    const weekend = deriveRecord({ date: "2026-01-03", checkIn: "10:00" }, rules);
    expect(estimateDayPay(weekend, rules, "13:00")).toBe(344.82);
    const holiday = deriveRecord({ date: "2026-01-01", checkIn: "09:00" }, rules);
    expect(estimateDayPay(holiday, rules, "12:00")).toBe(517.23);
  });

  it("下班打卡后按最终记录结算，含迟到和早退扣款", () => {
    const early = deriveRecord({ date: "2026-01-05", checkIn: "09:00", checkOut: "17:00" }, rules);
    expect(estimateDayPay(early, rules, "23:00")).toBe(439.76);
  });
});
