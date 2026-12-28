# src/services 模块规则

- 每个业务函数的第一个参数是显式 `userId`，并原样传给 repository；不提供跨用户的查询。
- 工时、状态、加班类型等派生字段在服务端用 `src/lib/attendance.ts` 重算后写入，不信任客户端提交的派生值。
- 薪资只按 `src/lib/payroll.ts` 的现有口径计算，不另写第二套公式。
- 业务逻辑放这里，路由只做参数校验（Zod）、取会话用户和返回响应。
