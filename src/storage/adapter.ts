/**
 * 对象存储适配器接口（S3 兼容 API）。
 * 当前阶段业务数据全部在 Postgres，暂无文件存储需求，因此只保留接口；
 * 以后需要导出文件 / 附件时，再实现 R2 / S3 版本并补充 ADR-005。
 */
export interface StorageAdapter {
  put(key: string, body: Uint8Array, contentType?: string): Promise<void>;
  get(key: string): Promise<Uint8Array | null>;
  delete(key: string): Promise<void>;
}
