import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";
import type { DatabaseAdapter } from "./adapter";

/** Node.js / 本地 Docker Postgres 适配器（@hono/node-server 入口使用） */
export function createNodeDatabase(databaseUrl: string): DatabaseAdapter {
  const pool = new pg.Pool({ connectionString: databaseUrl });
  const db = drizzle(pool, { schema });
  return {
    db,
    close: () => pool.end(),
  };
}
