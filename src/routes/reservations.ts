import { Hono } from "hono";
import { reservationInputSchema } from "../schemas";
import type { ReservationsRepository } from "../repositories/reservations";
import { listReservations, reservationsToCsv, submitReservation } from "../services/reservations";
import type { AppEnv } from "../app-env";
import { createRateLimiter } from "../lib/rate-limit";
import { parseJson } from "./helpers";

/** 每个 IP 在窗口内最多提交次数，防止公开接口被刷 */
const RESERVATION_RATE_LIMIT = 5;
const RESERVATION_RATE_WINDOW_MS = 10 * 60 * 1000;

/**
 * 取客户端 IP：
 * - Cloudflare Workers：优先 CF-Connecting-IP（由 Cloudflare 写入，客户端无法伪造）
 * - 反向代理：X-Forwarded-For 第一个地址，其次 X-Real-IP
 * - Node.js 直连（@hono/node-server 把 { incoming, outgoing } 放在 c.env）：取 socket 地址
 */
export function clientIp(c: {
  req: { header: (name: string) => string | undefined };
  env?: unknown;
}): string {
  const cf = c.req.header("cf-connecting-ip")?.trim();
  if (cf) return cf;
  const forwarded = c.req.header("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded;
  const realIp = c.req.header("x-real-ip")?.trim();
  if (realIp) return realIp;
  const incoming = (c.env as { incoming?: { socket?: { remoteAddress?: string } } } | undefined)
    ?.incoming;
  const remote = incoming?.socket?.remoteAddress?.trim();
  if (remote) return remote;
  return "unknown";
}

export function createReservationRoutes(deps: {
  reservationsRepo: ReservationsRepository;
  /** 允许导出预约名单的登录邮箱（小写）；空列表表示无人可导出 */
  adminEmails: string[];
}) {
  const app = new Hono<AppEnv>();
  const allowReservation = createRateLimiter({
    limit: RESERVATION_RATE_LIMIT,
    windowMs: RESERVATION_RATE_WINDOW_MS,
  });

  // 公开接口：无需登录（在 app.ts 中间件中放行）
  app.post("/", async (c) => {
    const limit = allowReservation(clientIp(c));
    if (!limit.allowed) {
      c.header("Retry-After", String(limit.retryAfterSeconds));
      return c.json({ error: "提交太频繁，请稍后再试" }, 429);
    }
    const body = await parseJson(c, reservationInputSchema);
    if (!body.ok) return body.response;
    await submitReservation(deps.reservationsRepo, body.data);
    return c.json({ ok: true }, 201);
  });

  // 仅管理员可导出预约名单
  app.get("/export", async (c) => {
    const user = c.get("user");
    if (!deps.adminEmails.includes(user.email.trim().toLowerCase())) {
      return c.json({ error: "无权导出预约名单" }, 403);
    }
    const csv = reservationsToCsv(await listReservations(deps.reservationsRepo));
    const date = new Date().toISOString().slice(0, 10);
    c.header("Content-Type", "text/csv; charset=utf-8");
    c.header("Content-Disposition", `attachment; filename="reservations-${date}.csv"`);
    return c.body(csv, 200);
  });

  return app;
}
