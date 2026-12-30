/** 固定窗口限流器：内存计数，适合单实例的简单防护 */
export interface RateLimiterOptions {
  /** 窗口内允许的请求次数 */
  limit: number;
  /** 窗口时长（毫秒） */
  windowMs: number;
  /** 最多保留的 key 数量，超出时丢弃最早的记录 */
  maxKeys?: number;
  /** 当前时间（毫秒），测试时可注入 */
  now?: () => number;
}

export interface RateLimitResult {
  allowed: boolean;
  /** 被限流时建议等待的秒数 */
  retryAfterSeconds: number;
}

export function createRateLimiter({
  limit,
  windowMs,
  maxKeys = 10000,
  now = Date.now,
}: RateLimiterOptions): (key: string) => RateLimitResult {
  const buckets = new Map<string, { count: number; resetAt: number }>();

  return (key) => {
    const current = now();
    let bucket = buckets.get(key);

    if (!bucket || current >= bucket.resetAt) {
      if (buckets.size >= maxKeys) {
        for (const [k, v] of buckets) {
          if (current >= v.resetAt) buckets.delete(k);
        }
        while (buckets.size >= maxKeys) {
          const oldest = buckets.keys().next().value;
          if (oldest === undefined || oldest === key) break;
          buckets.delete(oldest);
        }
      }
      bucket = { count: 0, resetAt: current + windowMs };
      buckets.set(key, bucket);
    }

    if (bucket.count >= limit) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - current) / 1000)),
      };
    }

    bucket.count += 1;
    return { allowed: true, retryAfterSeconds: 0 };
  };
}
