import type { PayrollRules } from "./types";

/** 默认薪资 / 考勤规则，首次启动时写入 data/settings.json */
export const defaultRules: PayrollRules = {
  monthlyBaseSalary: 10000,
  standardWorkdays: 21.75,
  standardHoursPerDay: 8,
  workStartTime: "09:00",
  workEndTime: "18:00",
  lateGraceMinutes: 0,
  overtimeWeekdayRate: 1.5,
  overtimeWeekendRate: 2.0,
  overtimeHolidayRate: 3.0,
  lateDeductionPerTime: 20,
  absentDeductionPerDay: 0,
  fullAttendanceBonus: 300,
  fixedDeduction: 0,
  holidays: [],
  currency: "¥",
};
