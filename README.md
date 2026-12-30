# 牛马打卡 · 多用户考勤与薪资核算系统

基于 **Hono + Vite + React + PostgreSQL** 的全栈个人应用，用于日常打卡考勤、加班统计与月度薪资核算。

支持多用户登录：每个用户的数据按账号隔离，保存在 PostgreSQL 中，换设备也不会丢失。

## 技术栈

| 层 | 选型 |
| --- | --- |
| 后端 | Hono（运行时无关，`src/app.ts`），Workers 入口 `src/worker.ts`，Node 入口 `src/server.ts` |
| 数据库 | Neon PostgreSQL（标准 Postgres），Drizzle ORM，迁移为纯 SQL（`src/db/migrations`） |
| 认证 | Better Auth 自托管（邮箱 + 密码，用户 / 会话表在自有 Postgres） |
| 前端 | Vite + React 19 + TypeScript + Tailwind CSS 3 + react-router-dom + lucide-react |
| 校验 | Zod（请求与响应校验） |
| 测试 | Vitest（`src/lib` 纯函数、service 层、API 路由） |
| 部署 | 后端 Cloudflare Workers，前端 Cloudflare Pages（纯静态产物） |

架构决策见 `docs/adr/`：Neon、Better Auth、Cloudflare 部署、从 Netlify 迁出。

## 主要功能

- **打卡首页**：上班 / 下班一键打卡，实时展示今日状态（正常、迟到、早退、缺勤、休息、节假日）。
- **考勤记录**：按月查看打卡明细，支持手动补录、修正上下班时间、填写备注、删除记录。
- **薪资核算**：按月汇总出勤天数、各类工时与加班时长，自动计算加班费、全勤奖、缺勤 / 迟到扣款，给出应发与实发工资。
- **规则设置**：基本工资、计薪天数、作息时间、加班倍率、迟到 / 缺勤扣款、全勤奖、固定扣除、法定节假日等均可配置。
- **备份 / 恢复**：导出全部数据为 JSON；可导入 JSON 备份（兼容旧版 localStorage 导出格式 `{ rules, records }`）。
- **PWA**：可“添加到主屏幕”以独立窗口打开；Service Worker 缓存应用外壳，离线时可打开已访问过的页面（API 数据仍需联网）。

## 薪资核算口径

- 时薪 = 月基本工资 ÷（月计薪天数 × 标准日工时）
- 日薪 = 月基本工资 ÷ 月计薪天数
- 加班费 = 时薪 × 加班时长 × 对应倍率（工作日 1.5 / 周末 2.0 / 节假日 3.0，可配置）
- 缺勤扣款 = 缺勤天数 ×（配置的每日缺勤扣款，未配置时按日薪计算）
- 全勤奖：无迟到、早退、缺勤时发放
- 应发 = 基本工资 + 加班费 + 全勤奖 − 缺勤扣款 − 迟到/早退扣款
- 实发 = 应发 − 社保公积金 / 个税等固定扣除

## 本地开发

需要 Node.js 20+、pnpm 与 Docker（本地 Postgres）。

```bash
# 1. 安装依赖
pnpm install

# 2. 启动本地 Postgres
docker compose up -d

# 3. 配置环境变量
cp .env.example .env
# 修改 BETTER_AUTH_SECRET（可用 openssl rand -base64 32 生成）
cp frontend/.env.example frontend/.env

# 4. 执行数据库迁移（纯 SQL：src/db/migrations/0001_init.sql）
pnpm db:migrate

# 5. 启动后端（http://localhost:3000）
pnpm dev:api

# 6. 另开终端启动前端（http://localhost:5173，/api 自动代理到后端）
pnpm dev:web
```

后端改用其他端口时（例如 `PORT=3001`），前端用 `API_PROXY_TARGET=http://localhost:3001 pnpm dev:web` 指定代理目标。

其他命令：

```bash
pnpm typecheck        # 后端 + 前端 TypeScript 检查
pnpm lint             # ESLint 检查
pnpm test             # Vitest 单元测试
pnpm db:migrate:check # 检查迁移文件
pnpm build            # 前端静态产物 dist/frontend + API 构建检查 dist/api
```

## 环境变量

| 变量 | 说明 |
| --- | --- |
| `DATABASE_URL` | Postgres 连接串（本地 Docker 或 Neon） |
| `BETTER_AUTH_SECRET` | Better Auth 会话签名密钥（切勿提交） |
| `BETTER_AUTH_URL` | 后端对外 origin，例如 `https://niuma-checkin-api.xxx.workers.dev` |
| `FRONTEND_ORIGIN` | 前端 origin，多个用逗号分隔；用于 CORS 与 Better Auth `trustedOrigins` |
| `SIGNUP_ALLOWED_EMAILS` | 可选。允许注册的邮箱白名单，多个用逗号分隔；留空默认开放注册，配置后只允许白名单邮箱 |
| `ADMIN_EMAILS` | 可选。可导出落地页预约名单的管理员邮箱，多个用逗号分隔；留空表示无人可导出 |
| `PORT` | Node 后端端口，默认 3000 |
| `VITE_API_BASE_URL` | 前端构建时注入的后端 API origin |

## API

所有 `/api/*`（除 `/api/health`、`/api/auth/*`、`POST /api/reservations`）都需要登录会话；`userId` 只取自会话，service 层显式按用户过滤。

| 方法 | 路径 | 作用 |
| --- | --- | --- |
| GET | `/api/health` | 健康检查 |
| * | `/api/auth/*` | Better Auth（注册、登录、退出、会话） |
| GET / PUT | `/api/rules` | 读取 / 保存当前用户规则 |
| GET | `/api/records?month=YYYY-MM` | 按月份列出记录（不传 month 返回全部） |
| GET | `/api/records/months` | 有记录的月份列表 |
| GET / PUT / DELETE | `/api/records/:date` | 读取 / 打卡或补录（服务端重新推导）/ 删除单日记录 |
| GET | `/api/salary?month=YYYY-MM` | 月度薪资核算结果 |
| GET | `/api/export` | 导出 JSON 备份 |
| POST | `/api/import` | 导入备份或旧版 localStorage 备份 |
| POST | `/api/reservations` | 提交落地页早鸟预约（公开，无需登录） |
| GET | `/api/reservations/export` | 导出预约名单 CSV（需登录，且邮箱在 `ADMIN_EMAILS` 中） |

`POST /api/reservations` 按访客 IP 限流（内存固定窗口，5 次 / 10 分钟，仅单实例生效）。生产 Workers 使用 `CF-Connecting-IP`；Node 入口在无 Cloudflare 头时信任 `X-Forwarded-For`，只应部署在可信反向代理后面。

## 部署

### 数据库（Neon）

1. 在 Neon 创建免费项目，复制标准 Postgres 连接串作为 `DATABASE_URL`。
2. 本地执行 `DATABASE_URL=<neon连接串> pnpm db:migrate`（或直接执行 `src/db/migrations/0001_init.sql`）。

### 后端（Cloudflare Workers）

1. 修改 `wrangler.toml` 中的 `BETTER_AUTH_URL`、`FRONTEND_ORIGIN`（`SIGNUP_ALLOWED_EMAILS` 默认留空即开放注册，需要限制时再填白名单）。
2. 设置密钥：

```bash
npx wrangler secret put DATABASE_URL
npx wrangler secret put BETTER_AUTH_SECRET
```

3. 部署：

```bash
npx wrangler deploy
```

### 前端（Cloudflare Pages）

- 构建命令：`pnpm build`
- 输出目录：`dist/frontend`
- 环境变量：`VITE_API_BASE_URL` = Workers 后端 origin
- `frontend/public/_redirects` 已配置 SPA 回退
- PWA：`frontend/public/manifest.webmanifest`、`frontend/public/sw.js`、`frontend/public/icons/`；图标可用 `node scripts/generate-pwa-icons.mjs` 重新生成

后端也可不用 Workers：用 `src/server.ts` 在任意 Node 环境运行（`pnpm dev:api` 或构建后运行），前端 `dist/frontend` 可部署到任意 CDN / Nginx。

## 旧版数据迁移（localStorage → Postgres）

1. 在旧站点「规则设置」页导出 JSON 备份（格式 `{ rules, records }`）。
2. 在新站点注册并登录，进入「规则设置」→「导入备份 / 旧版数据」，选择该 JSON。
3. 服务端校验后按当前用户写入：规则一并导入；记录按当前规则重新推导状态与工时；同一天冲突时保留 `updatedAt` 较新的记录。

## 目录结构

```text
.
├── src/                      # 后端（Hono）
│   ├── app.ts                # 运行时无关的 Hono 应用
│   ├── server.ts             # Node.js 入口（@hono/node-server）
│   ├── worker.ts             # Cloudflare Workers 入口
│   ├── config.ts             # 环境变量集中读取
│   ├── routes/               # rules / records / salary / backup 路由（auth 在 app.ts 挂载）
│   ├── services/             # 业务逻辑 + 按 userId 授权
│   ├── repositories/         # Drizzle 数据访问
│   ├── schemas/              # Zod 校验
│   ├── db/                   # schema.ts、adapter、node / neon 适配器、migrations/
│   ├── auth/                 # AuthAdapter 接口 + Better Auth 实现
│   ├── storage/              # StorageAdapter 接口（预留）
│   └── lib/                  # 纯函数（前后端共用）：考勤、薪资、日期、类型
├── frontend/                 # Vite + React 前端
│   ├── src/pages/            # 打卡 / 考勤 / 薪资 / 设置 / 登录
│   ├── src/components/       # 界面组件
│   ├── src/data/             # 数据接口：provider.ts 定义、http.ts 后端实现、local.ts 本地存储实现
│   └── src/auth/client.ts    # Better Auth 客户端
├── scripts/build-api.mjs     # Workers / Node 双入口构建检查
├── tests/                    # Vitest 单元测试
├── docs/adr/                 # 架构决策记录
├── docker-compose.yml        # 本地 Postgres
├── wrangler.toml             # Workers 配置
└── .env.example
```

## 免费层边界

- Neon 免费层约 1GB，不因空闲暂停。
- Cloudflare Workers 有请求数与 CPU 时间限制；Pages 每月构建次数有限。
- 个人打卡数据量很小，正常使用不会接近上限。接近上限时按 `docs/adr/0003` 的迁移路径迁到自托管 Postgres + Node。

## 许可

私有项目，仅供个人使用。
