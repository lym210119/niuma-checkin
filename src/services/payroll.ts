import { summarize } from "../lib/payroll";
import type { PayrollSummary } from "../lib/types";
import type { RecordsRepository } from "../repositories/records";
import type { RulesRepository } from "../repositories/rules";
import { getRules } from "./rules";

/** 月度薪资核算：只读取当前用户的记录与规则 */
export async function getMonthlySalary(
  recordsRepo: RecordsRepository,
  rulesRepo: RulesRepository,
  userId: string,
  month: string,
): Promise<PayrollSummary> {
  const [records, rules] = await Promise.all([
    recordsRepo.listByMonth(userId, month),
    getRules(rulesRepo, userId),
  ]);
  return summarize(records, rules, month);
}
