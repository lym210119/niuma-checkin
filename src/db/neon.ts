import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";
import type { AppDatabase, DatabaseAdapter } from "./adapter";

/**
 * Neon PostgreSQL HTTP 适配器（Cloudflare Workers 入口使用）。
 * 通过标准 Postgres 连接串访问 Neon；迁移到自托管 Postgres 时换用 createNodeDatabase。
 */
export function createNeonHttpDatabase(databaseUrl: string): DatabaseAdapter {
  const db = drizzle(neon(databaseUrl), { schema });
  return {
    db: db as unknown as AppDatabase,
  };
}
