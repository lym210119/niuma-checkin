import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "./schema";

/**
 * 业务代码使用的统一数据库类型。
 * Neon HTTP 驱动与 node-postgres 驱动的查询构造器 API 一致，
 * 因此以 node-postgres 的类型作为统一视图；切换数据库只需替换 DatabaseAdapter 实现。
 */
export type AppDatabase = NodePgDatabase<typeof schema>;

/** 数据库适配器：Node（本地 Docker / 自托管）与 Neon HTTP（Workers）各自实现 */
export interface DatabaseAdapter {
  db: AppDatabase;
  close?(): Promise<void>;
}
