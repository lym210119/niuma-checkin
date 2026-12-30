import {
  boolean,
  date,
  index,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * 数据库表定义（Drizzle schema）。
 * 所有时间戳统一使用 timestamptz；金额 / 工时使用 numeric 避免浮点误差。
 * 对应迁移文件：src/db/migrations/0001_init.sql、0002_reservations.sql
 */

/* ---------------- Better Auth 标准表（自托管，数据在自有 Postgres） ---------------- */

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)],
);

export const accounts = pgTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("accounts_user_id_idx").on(table.userId)],
);

export const verifications = pgTable(
  "verifications",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("verifications_identifier_idx").on(table.identifier)],
);

/* ---------------- 业务表 ---------------- */

export const payrollRules = pgTable("payroll_rules", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  monthlyBaseSalary: numeric("monthly_base_salary", { precision: 14, scale: 2, mode: "number" }).notNull(),
  standardWorkdays: numeric("standard_workdays", { precision: 6, scale: 2, mode: "number" }).notNull(),
  standardHoursPerDay: numeric("standard_hours_per_day", { precision: 5, scale: 2, mode: "number" }).notNull(),
  workStartTime: text("work_start_time").notNull(),
  workEndTime: text("work_end_time").notNull(),
  lateGraceMinutes: numeric("late_grace_minutes", { precision: 6, scale: 0, mode: "number" }).notNull(),
  overtimeWeekdayRate: numeric("overtime_weekday_rate", { precision: 5, scale: 2, mode: "number" }).notNull(),
  overtimeWeekendRate: numeric("overtime_weekend_rate", { precision: 5, scale: 2, mode: "number" }).notNull(),
  overtimeHolidayRate: numeric("overtime_holiday_rate", { precision: 5, scale: 2, mode: "number" }).notNull(),
  lateDeductionPerTime: numeric("late_deduction_per_time", { precision: 12, scale: 2, mode: "number" }).notNull(),
  absentDeductionPerDay: numeric("absent_deduction_per_day", { precision: 12, scale: 2, mode: "number" }).notNull(),
  fullAttendanceBonus: numeric("full_attendance_bonus", { precision: 12, scale: 2, mode: "number" }).notNull(),
  fixedDeduction: numeric("fixed_deduction", { precision: 12, scale: 2, mode: "number" }).notNull(),
  holidays: jsonb("holidays").$type<string[]>().notNull().default([]),
  currency: text("currency").notNull().default("¥"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** 落地页早鸟预约名单（不带 user_id，不含账号数据） */
export const reservations = pgTable("reservations", {
  id: uuid("id").primaryKey().defaultRandom(),
  contact: text("contact").notNull().unique(),
  name: text("name").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const attendanceRecords = pgTable(
  "attendance_records",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: date("date", { mode: "string" }).notNull(),
    checkIn: text("check_in"),
    checkOut: text("check_out"),
    status: text("status").notNull(),
    dayType: text("day_type").notNull(),
    note: text("note").notNull().default(""),
    regularHours: numeric("regular_hours", { precision: 6, scale: 1, mode: "number" }).notNull().default(0),
    overtimeHours: numeric("overtime_hours", { precision: 6, scale: 1, mode: "number" }).notNull().default(0),
    overtimeType: text("overtime_type"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("attendance_records_user_date_uidx").on(table.userId, table.date)],
);
