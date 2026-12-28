import { Hono } from "hono";
import { z } from "zod";
import { dateSchema, monthSchema, recordInputSchema, recordSchema } from "../schemas";
import type { RecordsRepository } from "../repositories/records";
import type { RulesRepository } from "../repositories/rules";
import {
  deleteRecord,
  getRecordByDate,
  listAllRecords,
  listRecordMonths,
  listRecordsByMonth,
  saveRecordFromInput,
} from "../services/records";
import type { AppEnv } from "../app-env";
import { parseJson, parseQuery } from "./helpers";

export function createRecordsRoutes(deps: {
  recordsRepo: RecordsRepository;
  rulesRepo: RulesRepository;
}) {
  const app = new Hono<AppEnv>();

  // 可选 month=YYYY-MM；未传时返回全部记录
  app.get("/", async (c) => {
    const user = c.get("user");
    const month = c.req.query("month");
    if (month === undefined) {
      const list = await listAllRecords(deps.recordsRepo, user.id);
      return c.json(z.array(recordSchema).parse(list));
    }
    const checked = parseQuery(c, monthSchema, month);
    if (!checked.ok) return checked.response;
    const list = await listRecordsByMonth(deps.recordsRepo, user.id, checked.data);
    return c.json(z.array(recordSchema).parse(list));
  });

  app.get("/months", async (c) => {
    const user = c.get("user");
    const months = await listRecordMonths(deps.recordsRepo, user.id);
    return c.json(z.array(monthSchema).parse(months));
  });

  app.get("/:date", async (c) => {
    const user = c.get("user");
    const checked = parseQuery(c, dateSchema, c.req.param("date"));
    if (!checked.ok) return checked.response;
    const record = await getRecordByDate(deps.recordsRepo, user.id, checked.data);
    if (!record) return c.json({ error: "记录不存在" }, 404);
    return c.json(recordSchema.parse(record));
  });

  app.put("/:date", async (c) => {
    const user = c.get("user");
    const checked = parseQuery(c, dateSchema, c.req.param("date"));
    if (!checked.ok) return checked.response;
    const body = await parseJson(c, recordInputSchema);
    if (!body.ok) return body.response;
    const record = await saveRecordFromInput(deps.recordsRepo, deps.rulesRepo, user.id, {
      date: checked.data,
      checkIn: body.data.checkIn ?? null,
      checkOut: body.data.checkOut ?? null,
      note: body.data.note ?? "",
    });
    return c.json(recordSchema.parse(record));
  });

  app.delete("/:date", async (c) => {
    const user = c.get("user");
    const checked = parseQuery(c, dateSchema, c.req.param("date"));
    if (!checked.ok) return checked.response;
    await deleteRecord(deps.recordsRepo, user.id, checked.data);
    return c.body(null, 204);
  });

  return app;
}
