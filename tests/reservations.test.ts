import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import type { AppEnv } from "../src/app-env";
import { createRateLimiter } from "../src/lib/rate-limit";
import { isValidContact, normalizeContact } from "../src/lib/reservation";
import type { Reservation, ReservationsRepository } from "../src/repositories/reservations";
import { clientIp, createReservationRoutes } from "../src/routes/reservations";
import {
  listReservations,
  reservationsToCsv,
  submitReservation,
} from "../src/services/reservations";

/** 内存版预约仓库：行为与 Drizzle 仓库一致（按 contact 去重） */
function createMemoryReservations() {
  const items = new Map<string, Reservation>();
  const reservationsRepo: ReservationsRepository = {
    async create(input) {
      if (items.has(input.contact)) return;
      items.set(input.contact, {
        contact: input.contact,
        name: input.name,
        createdAt: "2026-12-29T00:00:00.000Z",
      });
    },
    async list() {
      return Array.from(items.values()).map((r) => ({ ...r }));
    },
  };
  return { reservationsRepo, items };
}

function createTestApp(adminEmails: string[], userId = "user-a") {
  const { reservationsRepo, items } = createMemoryReservations();
  const app = new Hono<AppEnv>();
  app.use("*", async (c, next) => {
    c.set("user", { id: userId, email: `${userId}@example.com`, name: userId });
    await next();
  });
  app.route(
    "/api/reservations",
    createReservationRoutes({ reservationsRepo, adminEmails }),
  );
  return { app, items };
}

describe("预约联系方式校验", () => {
  it("规范化邮箱与手机号", () => {
    expect(normalizeContact("  Foo@Example.COM ")).toBe("foo@example.com");
    expect(normalizeContact(" 138-0013 8000 ")).toBe("13800138000");
  });

  it("接受邮箱和手机号，拒绝空值和乱填", () => {
    expect(isValidContact("foo@example.com")).toBe(true);
    expect(isValidContact("13800138000")).toBe(true);
    expect(isValidContact("+8613800138000")).toBe(true);
    expect(isValidContact("")).toBe(false);
    expect(isValidContact("abc")).toBe(false);
    expect(isValidContact("12345")).toBe(false);
  });
});

describe("预约 service 层", () => {
  it("提交后写入，重复联系方式不新增记录", async () => {
    const { reservationsRepo, items } = createMemoryReservations();
    await submitReservation(reservationsRepo, { contact: " A@Example.com ", name: " 小王 " });
    await submitReservation(reservationsRepo, { contact: "a@example.com", name: "小王" });
    const list = await listReservations(reservationsRepo);
    expect(list).toEqual([
      { contact: "a@example.com", name: "小王", createdAt: "2026-12-29T00:00:00.000Z" },
    ]);
    expect(items.size).toBe(1);
  });

  it("CSV 转义引号并带 BOM", () => {
    const csv = reservationsToCsv([
      { contact: "a@example.com", name: '小"王', createdAt: "2026-12-29T00:00:00.000Z" },
    ]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"称呼","联系方式","提交时间"');
    expect(csv).toContain('"小""王","a@example.com","2026-12-29T00:00:00.000Z"');
  });
});

describe("限流器", () => {
  it("窗口内超限拒绝，窗口过后恢复", () => {
    let time = 0;
    const allow = createRateLimiter({ limit: 2, windowMs: 1000, now: () => time });
    expect(allow("a").allowed).toBe(true);
    expect(allow("a").allowed).toBe(true);
    expect(allow("a")).toEqual({ allowed: false, retryAfterSeconds: 1 });
    expect(allow("b").allowed).toBe(true);
    time = 1000;
    expect(allow("a").allowed).toBe(true);
  });

  it("超过 maxKeys 时丢弃旧记录，内存有上限", () => {
    const time = 0;
    const allow = createRateLimiter({ limit: 1, windowMs: 1000, maxKeys: 2, now: () => time });
    allow("a");
    allow("b");
    allow("c");
    // 窗口内仍保留的 b 被限流；最早的 a 被淘汰，重新计数后恢复可用
    expect(allow("b")).toMatchObject({ allowed: false });
    expect(allow("a").allowed).toBe(true);
  });

  it("Retry-After 至少为 1 秒，并随窗口剩余时间递减", () => {
    let time = 0;
    const allow = createRateLimiter({ limit: 1, windowMs: 10_000, now: () => time });
    allow("a");
    expect(allow("a")).toEqual({ allowed: false, retryAfterSeconds: 10 });
    time = 9_100;
    expect(allow("a")).toEqual({ allowed: false, retryAfterSeconds: 1 });
    time = 9_999;
    expect(allow("a")).toEqual({ allowed: false, retryAfterSeconds: 1 });
  });
});

describe("客户端 IP 解析", () => {
  const fakeContext = (headers: Record<string, string>, env?: unknown) => ({
    req: { header: (name: string) => headers[name.toLowerCase()] },
    env,
  });

  it("Cloudflare 下优先 CF-Connecting-IP", () => {
    expect(
      clientIp(
        fakeContext({
          "cf-connecting-ip": " 9.9.9.9 ",
          "x-forwarded-for": "1.1.1.1",
          "x-real-ip": "2.2.2.2",
        }),
      ),
    ).toBe("9.9.9.9");
  });

  it("无 CF 头时取 X-Forwarded-For 第一个地址，其次 X-Real-IP", () => {
    expect(clientIp(fakeContext({ "x-forwarded-for": " 1.1.1.1 , 10.0.0.1" }))).toBe("1.1.1.1");
    expect(clientIp(fakeContext({ "x-real-ip": "2.2.2.2" }))).toBe("2.2.2.2");
  });

  it("Node 直连无代理头时取 socket 地址，否则为 unknown", () => {
    expect(
      clientIp(
        fakeContext({}, { incoming: { socket: { remoteAddress: "127.0.0.1" } } }),
      ),
    ).toBe("127.0.0.1");
    expect(clientIp(fakeContext({}))).toBe("unknown");
  });
});

describe("预约 API 路由", () => {
  it("POST 提交成功，非法联系方式返回 400", async () => {
    const { app, items } = createTestApp([]);
    const ok = await app.request("/api/reservations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ contact: "138-0013-8000", name: "" }),
    });
    expect(ok.status).toBe(201);
    expect(items.has("13800138000")).toBe(true);

    for (const bad of [{ contact: "" }, { contact: "abc" }, {}]) {
      const res = await app.request("/api/reservations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(bad),
      });
      expect(res.status).toBe(400);
    }
  });

  it("同一 IP 超过限流次数后返回 429", async () => {
    const { app } = createTestApp([]);
    const post = (contact: string, ip: string) =>
      app.request("/api/reservations", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": ip },
        body: JSON.stringify({ contact, name: "" }),
      });
    for (let i = 0; i < 5; i++) {
      expect((await post(`1380013800${i}`, "1.1.1.1")).status).toBe(201);
    }
    const blocked = await post("13800138009", "1.1.1.1");
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("retry-after")).toMatch(/^\d+$/);
    const retryAfter = Number(blocked.headers.get("retry-after"));
    expect(retryAfter).toBeGreaterThanOrEqual(1);
    expect(retryAfter).toBeLessThanOrEqual(600);
    expect(await blocked.json()).toEqual({ error: "提交太频繁，请稍后再试" });
    // 另一个 IP 不受影响
    expect((await post("13900139000", "2.2.2.2")).status).toBe(201);
  });

  it("CF-Connecting-IP 优先于 X-Forwarded-For，防止伪造 XFF 绕过限流", async () => {
    const { app } = createTestApp([]);
    const post = (contact: string, headers: Record<string, string>, env?: unknown) =>
      app.request(
        "/api/reservations",
        {
          method: "POST",
          headers: { "content-type": "application/json", ...headers },
          body: JSON.stringify({ contact, name: "" }),
        },
        env,
      );
    for (let i = 0; i < 5; i++) {
      expect(
        (await post(`1380013800${i}`, { "cf-connecting-ip": "1.1.1.1", "x-forwarded-for": `9.9.9.${i}` }))
          .status,
      ).toBe(201);
    }
    // 同一个 CF IP 换 XFF 仍被限流
    expect(
      (await post("13800138009", { "cf-connecting-ip": "1.1.1.1", "x-forwarded-for": "8.8.8.8" }))
        .status,
    ).toBe(429);
  });

  it("Node 直连按 socket 地址限流", async () => {
    const { app } = createTestApp([]);
    const post = (contact: string, ip: string) =>
      app.request(
        "/api/reservations",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ contact, name: "" }),
        },
        { incoming: { socket: { remoteAddress: ip } } },
      );
    for (let i = 0; i < 5; i++) {
      expect((await post(`1380013800${i}`, "10.0.0.1")).status).toBe(201);
    }
    expect((await post("13800138009", "10.0.0.1")).status).toBe(429);
    expect((await post("13900139000", "10.0.0.2")).status).toBe(201);
  });

  it("仅管理员可导出 CSV，非管理员返回 403", async () => {
    const admin = createTestApp(["user-a@example.com"]);
    await admin.app.request("/api/reservations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ contact: "a@example.com", name: "小王" }),
    });
    const res = await admin.app.request("/api/reservations/export");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/csv");
    expect(await res.text()).toContain("a@example.com");

    const guest = createTestApp(["someone-else@example.com"]);
    expect((await guest.app.request("/api/reservations/export")).status).toBe(403);
    const empty = createTestApp([]);
    expect((await empty.app.request("/api/reservations/export")).status).toBe(403);
  });
});
