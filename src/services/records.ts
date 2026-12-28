import { deriveRecord, type RecordInput } from "../lib/attendance";
import type { AttendanceRecord } from "../lib/types";
import type { RecordsRepository } from "../repositories/records";
import type { RulesRepository } from "../repositories/rules";
import { getRules } from "./rules";

/** 记录业务：userId 来自会话，所有操作都只作用于该用户的数据 */

export function listRecordsByMonth(
  repo: RecordsRepository,
  userId: string,
  month: string,
): Promise<AttendanceRecord[]> {
  return repo.listByMonth(userId, month);
}

export function listAllRecords(repo: RecordsRepository, userId: string): Promise<AttendanceRecord[]> {
  return repo.listByUser(userId);
}

export function listRecordMonths(repo: RecordsRepository, userId: string): Promise<string[]> {
  return repo.listMonths(userId);
}

export function getRecordByDate(
  repo: RecordsRepository,
  userId: string,
  date: string,
): Promise<AttendanceRecord | null> {
  return repo.findByDate(userId, date);
}

/** 用工时输入 + 当前规则重新推导并写入单日记录 */
export async function saveRecordFromInput(
  recordsRepo: RecordsRepository,
  rulesRepo: RulesRepository,
  userId: string,
  input: RecordInput,
): Promise<AttendanceRecord> {
  const rules = await getRules(rulesRepo, userId);
  const record = deriveRecord(input, rules);
  return recordsRepo.upsert(userId, record);
}

export function deleteRecord(
  repo: RecordsRepository,
  userId: string,
  date: string,
): Promise<void> {
  return repo.delete(userId, date);
}
