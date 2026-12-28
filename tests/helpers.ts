import type { AuthAdapter } from "../src/auth/adapter";
import type { AttendanceRecord, PayrollRules } from "../src/lib/types";
import type { RecordsRepository } from "../src/repositories/records";
import type { RulesRepository } from "../src/repositories/rules";

/** 内存版仓库：仅供单测使用，行为与 Drizzle 仓库一致 */
export function createMemoryStore() {
  const rulesByUser = new Map<string, PayrollRules>();
  const rulesUpdatedAtByUser = new Map<string, string>();
  const recordsByUser = new Map<string, Map<string, AttendanceRecord>>();

  const rulesRepo: RulesRepository = {
    async findByUser(userId) {
      const rules = rulesByUser.get(userId);
      return rules ? structuredClone(rules) : null;
    },
    async findUpdatedAt(userId) {
      return rulesByUser.has(userId) ? (rulesUpdatedAtByUser.get(userId) ?? null) : null;
    },
    async save(userId, rules) {
      rulesByUser.set(userId, structuredClone(rules));
      rulesUpdatedAtByUser.set(userId, new Date().toISOString());
      return structuredClone(rules);
    },
  };

  const recordsRepo: RecordsRepository = {
    async listByUser(userId) {
      return Array.from(recordsByUser.get(userId)?.values() ?? []).map((r) => structuredClone(r));
    },
    async listByMonth(userId, month) {
      return (await recordsRepo.listByUser(userId)).filter((r) => r.date.startsWith(month));
    },
    async listMonths(userId) {
      const months = new Set(
        (await recordsRepo.listByUser(userId)).map((r) => r.date.slice(0, 7)),
      );
      return Array.from(months).sort().reverse();
    },
    async findByDate(userId, date) {
      const record = recordsByUser.get(userId)?.get(date);
      return record ? structuredClone(record) : null;
    },
    async upsert(userId, record) {
      let map = recordsByUser.get(userId);
      if (!map) {
        map = new Map();
        recordsByUser.set(userId, map);
      }
      map.set(record.date, structuredClone(record));
      return structuredClone(record);
    },
    async delete(userId, date) {
      recordsByUser.get(userId)?.delete(date);
    },
  };

  return { rulesRepo, recordsRepo };
}

/** 测试用认证适配器：Authorization: Bearer <userId> */
export function createFakeAuth(): AuthAdapter {
  return {
    handler: async () => new Response("ok"),
    getSession: async (request) => {
      const header = request.headers.get("authorization");
      const match = header?.match(/^Bearer (.+)$/);
      if (!match) return null;
      return { id: match[1], email: `${match[1]}@example.com`, name: match[1] };
    },
  };
}
