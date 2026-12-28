import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import type { AppEnv } from "../src/app-env";
import { createBackupRoutes } from "../src/routes/backup";
import { createRecordsRoutes } from "../src/routes/records";
import { createRulesRoutes } from "../src/routes/rules";
import { createSalaryRoutes } from "../src/routes/salary";
import { createMemoryStore } from "./helpers";

/** 组装不带真实认证的路由子应用，并在测试中注入登录用户 */
function createTestApp(userId = "user-a") {
  const { rulesRepo, recordsRepo } = createMemoryStore();
  const app = new Hono<AppEnv>();
  app.use("*", async (c, next) => {
    c.set("user", { id: userId, email: `${userId}@example.com`, name: userId });
    await next();
  });
  app.route("/api/rules", createRulesRoutes({ rulesRepo }));
  app.route("/api/records", createRecordsRoutes({ recordsRepo, rulesRepo }));
  app.route("/api/salary", createSalaryRoutes({ recordsRepo, rulesRepo }));
  app.route("/api", createBackupRoutes({ recordsRepo, rulesRepo }));
  return app;
}

describe("API 路由校验", () => {
  it("GET /api/rules 返回默认规则", async () => {
    const res = await createTestApp().request("/api/rules");
    expect(res.status).toBe(200);
    const body = (await res.json()) as { monthlyBaseSalary: number };
    expect(body.monthlyBaseSalary).toBe(10000);
  });

  it("PUT /api/rules 拒绝非法规则", async () => {
    const res = await createTestApp().request("/api/rules", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ monthlyBaseSalary: -1 }),
    });
    expect(res.status).toBe(400);
  });

  it("PUT /api/records/:date 推导记录并可用 GET 读回", async () => {
    const app = createTestApp();
    const put = await app.request("/api/records/2026-01-05", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ checkIn: "09:00", checkOut: "20:00", note: "加班" }),
    });
    expect(put.status).toBe(200);
    const record = (await put.json()) as { overtimeHours: number; status: string };
    expect(record.status).toBe("normal");
    expect(record.overtimeHours).toBe(3);

    const month = await app.request("/api/records?month=2026-01");
    expect(month.status).toBe(200);
    expect((await month.json()) as unknown[]).toHaveLength(1);

    const del = await app.request("/api/records/2026-01-05", { method: "DELETE" });
    expect(del.status).toBe(204);
    const missing = await app.request("/api/records/2026-01-05");
    expect(missing.status).toBe(404);
  });

  it("拒绝非法日期与非法月份", async () => {
    const app = createTestApp();
    expect((await app.request("/api/records/2026-02-30")).status).toBe(400);
    expect((await app.request("/api/records?month=2026-13")).status).toBe(400);
    expect((await app.request("/api/salary?month=bad")).status).toBe(400);
    expect(
      (
        await app.request("/api/records/2026-01-05", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ checkIn: "25:00" }),
        })
      ).status,
    ).toBe(400);
  });

  it("GET /api/salary 返回核算结果，导出导入闭环", async () => {
    const app = createTestApp();
    await app.request("/api/records/2026-01-05", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ checkIn: "09:00", checkOut: "18:00" }),
    });

    const salary = await app.request("/api/salary?month=2026-01");
    expect(salary.status).toBe(200);
    const summary = (await salary.json()) as { hours: { regular: number } };
    expect(summary.hours.regular).toBe(8);

    const exported = await app.request("/api/export");
    expect(exported.status).toBe(200);
    const backup = await exported.json();

    const imported = await app.request("/api/import", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(backup),
    });
    expect(imported.status).toBe(200);
    expect(await imported.json()).toEqual({ rulesImported: true, imported: 0, skipped: 1 });
  });

  it("未登录访问业务 API 返回 401", async () => {
    const { rulesRepo, recordsRepo } = createMemoryStore();
    const app = new Hono<AppEnv>();
    app.use("/api/*", async (c, next) => {
      const header = c.req.header("authorization");
      if (!header) return c.json({ error: "未登录" }, 401);
      c.set("user", { id: "user-a", email: "a@example.com", name: "a" });
      await next();
    });
    app.route("/api/rules", createRulesRoutes({ rulesRepo }));
    app.route("/api/records", createRecordsRoutes({ recordsRepo, rulesRepo }));

    expect((await app.request("/api/rules")).status).toBe(401);
    expect(
      (await app.request("/api/rules", { headers: { authorization: "Bearer test" } })).status,
    ).toBe(200);
  });
});
