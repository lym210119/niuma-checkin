import type {
  AttendanceRecord,
  PayrollRules,
  PayrollSummary,
} from "./types";
import { monthKeyOf, round2, round1 } from "./dates";

/** 按月份汇总考勤并核算薪资 */
export function summarize(
  records: AttendanceRecord[],
  rules: PayrollRules,
  month: string,
): PayrollSummary {
  const list = records.filter((r) => monthKeyOf(r.date) === month);

  const presentDays = list.filter(
    (r) =>
      r.status === "normal" ||
      r.status === "late" ||
      r.status === "early_leave" ||
      r.overtimeHours > 0,
  ).length;
  const absentDays = list.filter((r) => r.status === "absent").length;
  const restDays = list.filter((r) => r.status === "rest").length;
  const holidayDays = list.filter((r) => r.status === "holiday").length;
  const lateCount = list.filter((r) => r.status === "late").length;
  const earlyLeaveCount = list.filter((r) => r.status === "early_leave").length;

  const regular = round1(list.reduce((s, r) => s + r.regularHours, 0));
  const weekdayOvertime = round1(
    list.filter((r) => r.overtimeType === "weekday").reduce((s, r) => s + r.overtimeHours, 0),
  );
  const weekendOvertime = round1(
    list.filter((r) => r.overtimeType === "weekend").reduce((s, r) => s + r.overtimeHours, 0),
  );
  const holidayOvertime = round1(
    list.filter((r) => r.overtimeType === "holiday").reduce((s, r) => s + r.overtimeHours, 0),
  );

  // 时薪 / 日薪
  const hourlyRate = round2(
    rules.monthlyBaseSalary / (rules.standardWorkdays * rules.standardHoursPerDay),
  );
  const dayRate = round2(rules.monthlyBaseSalary / rules.standardWorkdays);

  // 加班费
  const overtimePay = round2(
    hourlyRate *
      (weekdayOvertime * rules.overtimeWeekdayRate +
        weekendOvertime * rules.overtimeWeekendRate +
        holidayOvertime * rules.overtimeHolidayRate),
  );

  // 缺勤扣款：未配置每日扣款时按日薪计算
  const absentDeduction = round2(
    absentDays * (rules.absentDeductionPerDay > 0 ? rules.absentDeductionPerDay : dayRate),
  );

  // 迟到 / 早退扣款
  const attendanceDeduction = round2(
    (lateCount + earlyLeaveCount) * rules.lateDeductionPerTime,
  );

  // 全勤奖：无迟到、早退、缺勤才可获得
  const fullAttendance =
    lateCount === 0 && earlyLeaveCount === 0 && absentDays === 0;
  const fullAttendanceBonus = fullAttendance ? rules.fullAttendanceBonus : 0;

  const grossPay = round2(
    rules.monthlyBaseSalary +
      overtimePay +
      fullAttendanceBonus -
      absentDeduction -
      attendanceDeduction,
  );
  const netPay = round2(grossPay - rules.fixedDeduction);

  return {
    month,
    headcount: { presentDays, absentDays, restDays, holidayDays, lateCount, earlyLeaveCount },
    hours: { regular, weekdayOvertime, weekendOvertime, holidayOvertime },
    rates: { hourlyRate, dayRate },
    breakdown: {
      baseSalary: rules.monthlyBaseSalary,
      overtimePay,
      fullAttendanceBonus,
      absentDeduction,
      attendanceDeduction,
      fixedDeduction: rules.fixedDeduction,
      grossPay,
      netPay,
    },
  };
}
