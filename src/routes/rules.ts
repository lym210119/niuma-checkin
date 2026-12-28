import { Hono } from "hono";
import { rulesSchema } from "../schemas";
import type { RulesRepository } from "../repositories/rules";
import { getRules, saveRules } from "../services/rules";
import type { AppEnv } from "../app-env";
import { parseJson } from "./helpers";

export function createRulesRoutes(deps: { rulesRepo: RulesRepository }) {
  const app = new Hono<AppEnv>();

  app.get("/", async (c) => {
    const user = c.get("user");
    const rules = await getRules(deps.rulesRepo, user.id);
    return c.json(rulesSchema.parse(rules));
  });

  app.put("/", async (c) => {
    const user = c.get("user");
    const body = await parseJson(c, rulesSchema);
    if (!body.ok) return body.response;
    const saved = await saveRules(deps.rulesRepo, user.id, body.data);
    return c.json(rulesSchema.parse(saved));
  });

  return app;
}
