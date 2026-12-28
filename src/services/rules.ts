import { defaultRules } from "../lib/defaults";
import type { PayrollRules } from "../lib/types";
import type { RulesRepository } from "../repositories/rules";

/**
 * 规则业务。userId 必须来自已校验的会话（由路由传入），
 * 绝不接受请求体里的 userId；授权在 service 层显式按 userId 限定。
 */
export async function getRules(repo: RulesRepository, userId: string): Promise<PayrollRules> {
  const rules = await repo.findByUser(userId);
  return rules ?? { ...defaultRules };
}

export async function saveRules(
  repo: RulesRepository,
  userId: string,
  rules: PayrollRules,
): Promise<PayrollRules> {
  return repo.save(userId, rules);
}
