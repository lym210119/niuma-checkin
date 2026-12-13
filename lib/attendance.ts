import type {
  AttendanceRecord,
  AttendanceStatus,
  DayType,
  PayrollRules,
} from "./types";
import { getDayType, minutesOf, round1 } from "./dates";

export interface RecordInput {
  date: string;
  checkIn?: string | null;
  checkOut?: string | null;
  note?: string;
}

/** 由打卡时间与规则推导单日记录：状态、工时、加班类型 */
export function deriveRecord(input: RecordInput, rules: PayrollRules): AttendanceRecord {
  const dayType: DayType = getDayType(input.date, rules.holidays);
  const checkIn = input.checkIn ?? null;
  const checkOut = input.checkOut ?? null;
  const note = input.note ?? "";

  let status: AttendanceStatus = "normal";
  let regularHours = 0;
  let overtimeHours = 0;
  let overtimeType: AttendanceRecord["overtimeType"] = null;

  // 计算在岗总时长
  let totalHours = 0;
  if (checkIn && checkOut) {
    const diff = minutesOf(checkOut) - minutesOf(checkIn);
    totalHours = diff > 0 ? round1(diff / 60) : 0;
  }

  if (dayType === "holiday") {
    // 法定节假日：出勤部分全部计为节假日加班
    status = "holiday";
    regularHours = 0;
    overtimeHours = totalHours;
    overtimeType = totalHours > 0 ? "holiday" : null;
  } else if (dayType === "weekend") {
    if (checkIn) {
      status = "normal";
      regularHours = 0;
      overtimeHours = totalHours;
      overtimeType = totalHours > 0 ? "weekend" : null;
    } else {
      status = "rest";
      regularHours = 0;
      overtimeHours = 0;
      overtimeType = null;
    }
  } else {
    // 工作日
    if (!checkIn) {
      status = "absent";
    } else {
      const late =
        minutesOf(checkIn) > minutesOf(rules.workStartTime) + rules.lateGraceMinutes;
      const early =
        checkOut != null && minutesOf(checkOut) < minutesOf(rules.workEndTime);
      status = late ? "late" : early ? "early_leave" : "normal";

      regularHours = Math.min(totalHours, rules.standardHoursPerDay);
      const ot = round1(totalHours - rules.standardHoursPerDay);
      overtimeHours = ot > 0 ? ot : 0;
      overtimeType = overtimeHours > 0 ? "weekday" : null;
    }
  }

  return {
    date: input.date,
    checkIn,
    checkOut,
    status,
    dayType,
    note,
    regularHours: round1(regularHours),
    overtimeHours,
    overtimeType,
    updatedAt: new Date().toISOString(),
  };
}
