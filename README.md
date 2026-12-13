# 牛马打卡 · 个人考勤与薪资核算系统

基于 **Next.js 15（App Router）+ TypeScript + Tailwind CSS** 的**纯前端单机版**个人应用，用于日常打卡考勤、加班统计与月度薪资核算。

数据保存在**当前浏览器**的 localStorage 中，无需服务器、无需数据库；构建产物为纯静态站点，可部署到任意免费静态托管。

## 当前线上部署

- 地址：https://niuma-checkin.netlify.app
- 平台：Netlify，已关联 GitHub 仓库连续部署（auto publishing 开启，生产分支 `master`）。
- 代码仓库：
  - GitHub（Netlify 联动源，公开）：https://github.com/lym210119/niuma-checkin
  - Gitee（私有备份）：https://gitee.com/style65/niuma-checkin
- **自动联动**：向 GitHub `master` 推送代码后，Netlify 自动 `npm run build` 并发布 `out/` 目录，无需手动上传。Gitee 作为国内备份，与 GitHub 双推即可。
- 本地构建：`npm run build`，产物在 `out/`。

## 主要功能

- **打卡首页**：上班 / 下班一键打卡，实时展示今日状态（正常、迟到、早退、缺勤、休息、节假日）。
- **考勤记录**：按月查看打卡明细，支持手动补录、修正上下班时间、填写备注、删除记录。
- **薪资核算**：按月汇总出勤天数、各类工时与加班时长，自动计算加班费、全勤奖、缺勤 / 迟到扣款，给出应发与实发工资。
- **规则设置**：基本工资、计薪天数、作息时间、加班倍率、迟到 / 缺勤扣款、全勤奖、固定扣除、法定节假日等均可配置。
- **备份 / 恢复**：一键导出全部数据为 JSON 文件，也可从 JSON 备份导入恢复。

## 薪资核算口径

- 时薪 = 月基本工资 ÷（月计薪天数 × 标准日工时）
- 日薪 = 月基本工资 ÷ 月计薪天数
- 加班费 = 时薪 × 加班时长 × 对应倍率（工作日 1.5 / 周末 2.0 / 节假日 3.0，可配置）
- 缺勤扣款 = 缺勤天数 ×（配置的每日缺勤扣款，未配置时按日薪计算）
- 全勤奖：无迟到、早退、缺勤时发放
- 应发 = 基本工资 + 加班费 + 全勤奖 − 缺勤扣款 − 迟到/早退扣款
- 实发 = 应发 − 社保公积金 / 个税等固定扣除

## 技术栈

| 层 | 选型 |
| --- | --- |
| 框架 | Next.js 15 App Router（React 19），`output: "export"` 静态导出 |
| 语言 | TypeScript（strict） |
| 样式 | Tailwind CSS 3，移动端优先响应式布局（桌面顶部导航 / 手机底部 Tab 栏） |
| 图标 | lucide-react |
| 数据存储 | 浏览器 localStorage（无后端、无数据库） |

## 本地开发

```bash
# 安装依赖
npm install

# 本地开发（默认 http://localhost:3000）
npm run dev

# 生产构建：产物输出到 out/ 目录
npm run build
```

## 部署与更新

当前已通过 **Netlify + GitHub** 连续部署：

- 推送代码到 GitHub `master` → Netlify 自动执行 `npm run build` → 发布 `out/` 目录。
- 构建命令、发布目录由 `netlify.toml` 声明，无需在控制台手动配置。
- 本地双推备份：

```bash
git push origin master    # Gitee 备份
git push github master    # GitHub 联动源，触发自动部署
```

其他可选静态托管（Cloudflare Pages / Vercel / 本机 `npx serve out`）同样上传 `out/` 即可。

## 数据说明（重要）

- 所有考勤与薪资数据仅保存在**当前浏览器**的 localStorage 中，不上传服务器、不进 Git。
- **清除浏览器缓存 / 换浏览器 / 换设备会导致数据丢失**，请定期在「规则设置」页**导出备份 JSON**。
- 换设备时：在旧设备导出 JSON → 新设备打开站点 → 导入备份即可恢复。
- 当前为单人使用场景；若后续需要多人协作或云端持久化，可再将数据层替换为云数据库。

## 目录结构

```
niuma-checkin/
├── app/
│   ├── page.tsx            # 打卡首页
│   ├── attendance/         # 考勤记录页
│   ├── salary/            # 薪资核算页
│   └── settings/           # 规则设置页
├── components/             # 界面组件
├── lib/
│   ├── store.ts            # 浏览器 localStorage 数据层（含导出/导入）
│   ├── attendance.ts       # 单日记录推导（纯函数）
│   ├── payroll.ts         # 月度薪资核算（纯函数）
│   ├── dates.ts / format.ts / meta.ts / types.ts / defaults.ts
└── out/                    # 静态构建产物（git 忽略）
```

## 许可

私有项目，仅供个人使用。
