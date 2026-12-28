import { Hono } from "hono";
import { backupImportSchema, backupSchema, importResultSchema } from "../schemas";
import type { RecordsRepository } from "../repositories/records";
import type { RulesRepository } from "../repositories/rules";
import { exportBackup, importBackup } from "../services/backup";
import type { AppEnv } from "../app-env";
import { parseJson } from "./helpers";

export function createBackupRoutes(deps: {
  recordsRepo: RecordsRepository;
  rulesRepo: RulesRepository;
}) {
  const app = new Hono<AppEnv>();

  app.get("/export", async (c) => {
    const user = c.get("user");
    const data = await exportBackup(deps.rulesRepo, deps.recordsRepo, user.id);
    return c.json(backupSchema.parse(data));
  });

  app.post("/import", async (c) => {
    const user = c.get("user");
    const body = await parseJson(c, backupImportSchema);
    if (!body.ok) return body.response;
    const result = await importBackup(deps.rulesRepo, deps.recordsRepo, user.id, body.data);
    return c.json(importResultSchema.parse(result));
  });

  return app;
}
