# src/storage 模块规则

- 当前只有 `StorageAdapter` 接口，没有实现；业务数据全部在 Postgres，暂无文件存储需求。
- 以后实现 R2 或 S3 时，必须走 S3 兼容 API，只通过 endpoint / 凭证切换，不调用专有存储原语。
- 实现前先写 ADR 并经人类确认，再添加依赖与环境变量，同步更新 `.env.example`。
