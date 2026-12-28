import { eq } from "drizzle-orm";
import type { AppDatabase } from "../db/adapter";
import { payrollRules } from "../db/schema";
import type { PayrollRules } from "../lib/types";

/**
 * 规则仓库：所有查询与写入都显式按 userId 限定归属。
 */
export interface RulesRepository {
  findByUser(userId: string): Promise<PayrollRules | null>;
  save(userId: string, rules: PayrollRules): Promise<PayrollRules>;
}

function toDomain(row: typeof payrollRules.$inferSelect): PayrollRules {
  return {
    monthlyBaseSalary: row.monthlyBaseSalary,
    standardWorkdays: row.standardWorkdays,
    standardHoursPerDay: row.standardHoursPerDay,
    workStartTime: row.workStartTime,
    workEndTime: row.workEndTime,
    lateGraceMinutes: row.lateGraceMinutes,
    overtimeWeekdayRate: row.overtimeWeekdayRate,
    overtimeWeekendRate: row.overtimeWeekendRate,
    overtimeHolidayRate: row.overtimeHolidayRate,
    lateDeductionPerTime: row.lateDeductionPerTime,
    absentDeductionPerDay: row.absentDeductionPerDay,
    fullAttendanceBonus: row.fullAttendanceBonus,
    fixedDeduction: row.fixedDeduction,
    holidays: row.holidays ?? [],
    currency: row.currency,
  };
}

export function createRulesRepository(db: AppDatabase): RulesRepository {
  return {
    async findByUser(userId) {
      const [row] = await db
        .select()
        .from(payrollRules)
        .where(eq(payrollRules.userId, userId))
        .limit(1);
      return row ? toDomain(row) : null;
    },

    async save(userId, rules) {
      const values = { ...rules, userId, updatedAt: new Date() };
      const [row] = await db
        .insert(payrollRules)
        .values(values)
        .onConflictDoUpdate({
          target: payrollRules.userId,
          set: { ...rules, updatedAt: new Date() },
        })
        .returning();
      return toDomain(row);
    },
  };
}
