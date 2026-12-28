/** 考勤与薪资核算领域模型 */

/** 日期类型：工作日 / 周末 / 法定节假日 */
export type DayType = "workday" | "weekend" | "holiday";

/** 考勤状态 */
export type AttendanceStatus =
  | "normal"       // 正常
  | "late"         // 迟到
  | "early_leave"  // 早退
  | "absent"       // 缺勤
  | "rest"         // 休息（未加班的周末）
  | "holiday";     // 法定节假日

/** 单日打卡记录 */
export interface AttendanceRecord {
  /** YYYY-MM-DD */
  date: string;
  /** 上班打卡 HH:mm，未打卡为 null */
  checkIn: string | null;
  /** 下班打卡 HH:mm，未打卡为 null */
  checkOut: string | null;
  status: AttendanceStatus;
  dayType: DayType;
  note: string;
  /** 正常工时（小时） */
  regularHours: number;
  /** 加班工时（小时） */
  overtimeHours: number;
  /** 加班适用倍率类型 */
  overtimeType: "weekday" | "weekend" | "holiday" | null;
  updatedAt: string;
}

/** 薪资与考勤规则（可在设置页修改） */
export interface PayrollRules {
  /** 月基本工资（元） */
  monthlyBaseSalary: number;
  /** 月计薪天数，默认 21.75 */
  standardWorkdays: number;
  /** 标准日工时（小时），默认 8 */
  standardHoursPerDay: number;
  /** 上班时间 HH:mm */
  workStartTime: string;
  /** 下班时间 HH:mm */
  workEndTime: string;
  /** 迟到宽限分钟数 */
  lateGraceMinutes: number;
  /** 工作日加班倍率 */
  overtimeWeekdayRate: number;
  /** 周末加班倍率 */
  overtimeWeekendRate: number;
  /** 法定节假日加班倍率 */
  overtimeHolidayRate: number;
  /** 每次迟到 / 早退扣款（元） */
  lateDeductionPerTime: number;
  /** 缺勤扣款 / 天（元），填 0 表示按日薪自动计算 */
  absentDeductionPerDay: number;
  /** 全勤奖（元） */
  fullAttendanceBonus: number;
  /** 社保公积金 / 个税等固定月扣除（元） */
  fixedDeduction: number;
  /** 法定节假日列表 YYYY-MM-DD */
  holidays: string[];
  /** 货币符号 */
  currency: string;
}

/** 月度薪资核算结果 */
export interface PayrollSummary {
  month: string;
  headcount: {
    presentDays: number;
    absentDays: number;
    restDays: number;
    holidayDays: number;
    lateCount: number;
    earlyLeaveCount: number;
  };
  hours: {
    regular: number;
    weekdayOvertime: number;
    weekendOvertime: number;
    holidayOvertime: number;
  };
  rates: {
    hourlyRate: number;
    dayRate: number;
  };
  breakdown: {
    baseSalary: number;
    overtimePay: number;
    fullAttendanceBonus: number;
    absentDeduction: number;
    attendanceDeduction: number;
    fixedDeduction: number;
    grossPay: number;
    netPay: number;
  };
}
