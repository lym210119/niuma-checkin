import { Hono } from "hono";
import { cors } from "hono/cors";
import { HTTPException } from "hono/http-exception";
import type { AuthAdapter } from "./auth/adapter";
import type { AppDatabase } from "./db/adapter";
import { createBackupRoutes } from "./routes/backup";
import { createRecordsRoutes } from "./routes/records";
import { createReservationRoutes } from "./routes/reservations";
import { createRulesRoutes } from "./routes/rules";
import { createSalaryRoutes } from "./routes/salary";
import { createRecordsRepository } from "./repositories/records";
import { createReservationsRepository } from "./repositories/reservations";
import { createRulesRepository } from "./repositories/rules";
import type { AppEnv } from "./app-env";

export interface CreateAppOptions {
  db: AppDatabase;
  auth: AuthAdapter;
  /** 允许跨域访问 API 的前端 origin 列表（Credentials 模式不允许通配符） */
  frontendOrigins: string[];
  /** 可导出预约名单的管理员邮箱（小写） */
  adminEmails: string[];
}

/**
 * 运行时无关的 Hono 应用：
 * - Cloudflare Workers：src/worker.ts `export default { fetch }`
 * - Node.js：src/server.ts 通过 @hono/node-server 启动
 */
export function createApp({ db, auth, frontendOrigins, adminEmails }: CreateAppOptions) {
  const app = new Hono<AppEnv>();

  // CORS 必须放在最前面，并允许跨域携带会话 cookie
  app.use(
    "/api/*",
    cors({
      origin: (origin) => (frontendOrigins.includes(origin) ? origin : undefined),
      allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      allowHeaders: ["Content-Type"],
      credentials: true,
      maxAge: 600,
    }),
  );

  // 健康检查（公开）
  app.get("/api/health", (c) => c.json({ ok: true }));

  // Better Auth 自带路由（/api/auth/*），自行处理会话与 cookie
  app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));

  // 其余 API 需要登录；userId 只取自会话，绝不从请求参数读取
  app.use("/api/*", async (c, next) => {
    if (c.req.path.startsWith("/api/auth")) return next();
    // 落地页预约提交是公开接口
    if (c.req.method === "POST" && /^\/api\/reservations\/?$/.test(c.req.path)) return next();
    const user = await auth.getSession(c.req.raw);
    if (!user) return c.json({ error: "未登录" }, 401);
    c.set("user", user);
    await next();
  });

  const rulesRepo = createRulesRepository(db);
  const recordsRepo = createRecordsRepository(db);
  const reservationsRepo = createReservationsRepository(db);

  app.route("/api/rules", createRulesRoutes({ rulesRepo }));
  app.route("/api/records", createRecordsRoutes({ recordsRepo, rulesRepo }));
  app.route("/api/salary", createSalaryRoutes({ recordsRepo, rulesRepo }));
  app.route("/api", createBackupRoutes({ recordsRepo, rulesRepo }));
  app.route(
    "/api/reservations",
    createReservationRoutes({ reservationsRepo, adminEmails }),
  );

  app.notFound((c) => c.json({ error: "接口不存在" }, 404));

  app.onError((err, c) => {
    if (err instanceof HTTPException) {
      return c.json({ error: err.message }, err.status);
    }
    console.error("未处理的 API 错误：", err);
    return c.json({ error: "服务器内部错误" }, 500);
  });

  return app;
}
