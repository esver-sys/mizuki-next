const windowMs = 5 * 60 * 1000;
const maxAttempts = 20;

interface AttemptRecord {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, AttemptRecord>();

/**
 * 针对密码解锁接口的进程内简单限流：每个 key（如 `IP|资源`）在滑动窗口内
 * 只允许 maxAttempts 次尝试，超限后返回剩余等待毫秒数。命中成功密码时调用
 * reset() 清空该 key，避免正确访客被自身错误尝试锁住。
 * 多实例部署时各进程独立计数，可作为部署层限流的兜底。
 */
export function checkUnlockRateLimit(key: string, reset = false): number | null {
  const now = Date.now();
  if (reset) {
    buckets.delete(key);
    return null;
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }
  bucket.count += 1;
  if (bucket.count > maxAttempts) return bucket.resetAt - now;
  return null;
}

export function unlockRateLimitKey(request: Request, scope: string, target: string) {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  const ip = forwarded.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  return `${scope}|${ip}|${target}`;
}

export const rateLimitHeaders = (retryAfterMs: number) => ({
  "Retry-After": String(Math.ceil(retryAfterMs / 1000)),
  "Cache-Control": "no-store",
});
