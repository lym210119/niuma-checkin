import { z } from "zod";
import { isValidContact, normalizeContact } from "../lib/reservation";

/** 日期 YYYY-MM-DD（必须是真实存在的日期） */
export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "日期格式应为 YYYY-MM-DD")
  .refine((value) => {
    const d = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
  }, "日期不合法");

/** 月份 YYYY-MM */
export const monthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "月份格式应为 YYYY-MM");

/** 时间 HH:mm */
export const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "时间格式应为 HH:mm");

export const rulesSchema = z.object({
  monthlyBaseSalary: z.number().nonnegative().max(1e9),
  standardWorkdays: z.number().positive().max(366),
  standardHoursPerDay: z.number().positive().max(24),
  workStartTime: timeSchema,
  workEndTime: timeSchema,
  lateGraceMinutes: z.number().int().nonnegative().max(1440),
  overtimeWeekdayRate: z.number().nonnegative().max(100),
  overtimeWeekendRate: z.number().nonnegative().max(100),
  overtimeHolidayRate: z.number().nonnegative().max(100),
  lateDeductionPerTime: z.number().nonnegative().max(1e7),
  absentDeductionPerDay: z.number().nonnegative().max(1e7),
  fullAttendanceBonus: z.number().nonnegative().max(1e7),
  fixedDeduction: z.number().nonnegative().max(1e7),
  holidays: z.array(dateSchema).max(366),
  currency: z.string().min(1).max(8),
});

export const recordInputSchema = z.object({
  checkIn: timeSchema.nullable().optional(),
  checkOut: timeSchema.nullable().optional(),
  note: z.string().max(500).optional(),
});

export const recordSchema = z.object({
  date: dateSchema,
  checkIn: timeSchema.nullable(),
  checkOut: timeSchema.nullable(),
  status: z.enum(["normal", "late", "early_leave", "absent", "rest", "holiday"]),
  dayType: z.enum(["workday", "weekend", "holiday"]),
  note: z.string(),
  regularHours: z.number(),
  overtimeHours: z.number(),
  overtimeType: z.enum(["weekday", "weekend", "holiday"]).nullable(),
  updatedAt: z.string(),
});

export const summarySchema = z.object({
  month: monthSchema,
  headcount: z.object({
    presentDays: z.number(),
    absentDays: z.number(),
    restDays: z.number(),
    holidayDays: z.number(),
    lateCount: z.number(),
    earlyLeaveCount: z.number(),
  }),
  hours: z.object({
    regular: z.number(),
    weekdayOvertime: z.number(),
    weekendOvertime: z.number(),
    holidayOvertime: z.number(),
  }),
  rates: z.object({
    hourlyRate: z.number(),
    dayRate: z.number(),
  }),
  breakdown: z.object({
    baseSalary: z.number(),
    overtimePay: z.number(),
    fullAttendanceBonus: z.number(),
    absentDeduction: z.number(),
    attendanceDeduction: z.number(),
    fixedDeduction: z.number(),
    grossPay: z.number(),
    netPay: z.number(),
  }),
});

/** 备份导出格式（与旧版 localStorage 导出格式兼容：{ rules, records }） */
export const backupSchema = z.object({
  rules: rulesSchema,
  records: z.record(z.string(), recordSchema),
});

/** 导入格式：兼容旧版备份；records 允许只带输入字段，派生字段在服务端重算 */
export const backupImportSchema = z.object({
  rules: rulesSchema.optional(),
  /** 本机规则更新时间；带此字段时只在云端没有规则或本机更新更晚时才导入规则 */
  rulesUpdatedAt: z.string().max(64).optional(),
  records: z
    .record(
      z.string(),
      z.object({
        date: dateSchema.optional(),
        checkIn: timeSchema.nullable().optional(),
        checkOut: timeSchema.nullable().optional(),
        note: z.string().max(500).optional(),
        updatedAt: z.string().optional(),
      }),
    )
    .optional(),
});

export const importResultSchema = z.object({
  rulesImported: z.boolean(),
  imported: z.number(),
  skipped: z.number(),
});

/** 落地页预约：联系方式必填（邮箱或手机号），称呼选填 */
export const reservationInputSchema = z.object({
  contact: z
    .string()
    .max(100, "联系方式太长")
    .transform(normalizeContact)
    .refine(isValidContact, "请填写有效的邮箱或手机号"),
  name: z.string().trim().max(50, "称呼太长").optional().default(""),
});

export type BackupImport = z.infer<typeof backupImportSchema>;
