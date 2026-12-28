import { and, desc, eq, gte, lte } from "drizzle-orm";
import type { AppDatabase } from "../db/adapter";
import { attendanceRecords } from "../db/schema";
import type { AttendanceRecord } from "../lib/types";

/**
 * 打卡记录仓库：所有查询与写入都显式按 userId 限定归属。
 */
export interface RecordsRepository {
  listByUser(userId: string): Promise<AttendanceRecord[]>;
  listByMonth(userId: string, month: string): Promise<AttendanceRecord[]>;
  listMonths(userId: string): Promise<string[]>;
  findByDate(userId: string, date: string): Promise<AttendanceRecord | null>;
  upsert(userId: string, record: AttendanceRecord): Promise<AttendanceRecord>;
  delete(userId: string, date: string): Promise<void>;
}

function toDomain(row: typeof attendanceRecords.$inferSelect): AttendanceRecord {
  return {
    date: row.date,
    checkIn: row.checkIn,
    checkOut: row.checkOut,
    status: row.status as AttendanceRecord["status"],
    dayType: row.dayType as AttendanceRecord["dayType"],
    note: row.note,
    regularHours: row.regularHours,
    overtimeHours: row.overtimeHours,
    overtimeType: row.overtimeType as AttendanceRecord["overtimeType"],
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toValues(record: AttendanceRecord) {
  return {
    checkIn: record.checkIn,
    checkOut: record.checkOut,
    status: record.status,
    dayType: record.dayType,
    note: record.note,
    regularHours: record.regularHours,
    overtimeHours: record.overtimeHours,
    overtimeType: record.overtimeType,
    updatedAt: new Date(record.updatedAt || Date.now()),
  };
}

export function createRecordsRepository(db: AppDatabase): RecordsRepository {
  return {
    async listByUser(userId) {
      const rows = await db
        .select()
        .from(attendanceRecords)
        .where(eq(attendanceRecords.userId, userId))
        .orderBy(attendanceRecords.date);
      return rows.map(toDomain);
    },

    async listByMonth(userId, month) {
      const rows = await db
        .select()
        .from(attendanceRecords)
        .where(
          and(
            eq(attendanceRecords.userId, userId),
            gte(attendanceRecords.date, `${month}-01`),
            lte(attendanceRecords.date, `${month}-31`),
          ),
        )
        .orderBy(attendanceRecords.date);
      return rows.map(toDomain);
    },

    async listMonths(userId) {
      const rows = await db
        .selectDistinct({ date: attendanceRecords.date })
        .from(attendanceRecords)
        .where(eq(attendanceRecords.userId, userId))
        .orderBy(desc(attendanceRecords.date));
      const months = new Set<string>();
      for (const row of rows) months.add(row.date.slice(0, 7));
      return Array.from(months);
    },

    async findByDate(userId, date) {
      const [row] = await db
        .select()
        .from(attendanceRecords)
        .where(and(eq(attendanceRecords.userId, userId), eq(attendanceRecords.date, date)))
        .limit(1);
      return row ? toDomain(row) : null;
    },

    async upsert(userId, record) {
      const values = toValues(record);
      const [row] = await db
        .insert(attendanceRecords)
        .values({ userId, date: record.date, ...values })
        .onConflictDoUpdate({
          target: [attendanceRecords.userId, attendanceRecords.date],
          set: values,
        })
        .returning();
      return toDomain(row);
    },

    async delete(userId, date) {
      await db
        .delete(attendanceRecords)
        .where(and(eq(attendanceRecords.userId, userId), eq(attendanceRecords.date, date)));
    },
  };
}
