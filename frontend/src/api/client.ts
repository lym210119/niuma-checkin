import { createHttpProvider } from "@/data/http";

/**
 * 兼容入口：页面现有调用 `api.*` 走 HTTP 实现（登录态）。
 * 数据接口定义见 src/data/provider.ts，免注册本地实现见 src/data/local.ts。
 */
export const api = createHttpProvider();

export { API_BASE, ApiError, errorMessage } from "@/data/http";
export type { BackupPayload, ImportResult, RecordInputPayload } from "@/data/provider";
