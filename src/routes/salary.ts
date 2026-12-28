import { Hono } from "hono";
import { monthSchema, summarySchema } from "../schemas";
import type { RecordsRepository } from "../repositories/records";
import type { RulesRepository } from "../repositories/rules";
import { getMonthlySalary } from "../services/payroll";
import type { AppEnv } from "../app-env";
import { parseQuery } from "./helpers";

export function createSalaryRoutes(deps: {
  recordsRepo: RecordsRepository;
  rulesRepo: RulesRepository;
}) {
  const app = new Hono<AppEnv>();

  app.get("/", async (c) => {
    const user = c.get("user");
    const checked = parseQuery(c, monthSchema, c.req.query("month"));
    if (!checked.ok) return checked.response;
    const summary = await getMonthlySalary(
      deps.recordsRepo,
      deps.rulesRepo,
      user.id,
      checked.data,
    );
    return c.json(summarySchema.parse(summary));
  });

  return app;
}
