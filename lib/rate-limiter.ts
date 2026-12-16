interface RateLimitRecord {
  timestamps: number[];
}

const MAX_TRACKED_IPS = 10_000;

const globalForRateLimit = globalThis as typeof globalThis & {
  __urlShortenerRateLimitMap?: Map<string, RateLimitRecord>;
};

const ipRequestMap: Map<string, RateLimitRecord> =
  globalForRateLimit.__urlShortenerRateLimitMap ??
  (globalForRateLimit.__urlShortenerRateLimitMap = new Map<string, RateLimitRecord>());

function pruneExpiredEntries(now: number, windowMs: number) {
  for (const [key, record] of ipRequestMap) {
    const active = record.timestamps.filter((ts) => now - ts < windowMs);
    if (active.length === 0) {
      ipRequestMap.delete(key);
    } else if (active.length !== record.timestamps.length) {
      ipRequestMap.set(key, { timestamps: active });
    }
  }

  // ถ้ายังเกินขีดจำกัด ให้ลบ entry ที่เก่าที่สุดออกเพื่อป้องกัน Memory Leak
  while (ipRequestMap.size >= MAX_TRACKED_IPS) {
    const oldestKey = ipRequestMap.keys().next().value;
    if (oldestKey === undefined) break;
    ipRequestMap.delete(oldestKey);
  }
}

export function checkRateLimit(
  ip: string,
  limit: number = 5,
  windowMs: number = 60_000
): { allowed: boolean; remaining: number; resetMs: number } {
  const now = Date.now();
  const normalizedIp = ip.slice(0, 128);
  const existing = ipRequestMap.get(normalizedIp);

  // ลบ timestamp ที่เก่าเกิน windowMs ออกไป
  const validTimestamps = existing
    ? existing.timestamps.filter((ts) => now - ts < windowMs)
    : [];

  if (validTimestamps.length >= limit) {
    ipRequestMap.set(normalizedIp, { timestamps: validTimestamps });
    const oldestTimestamp = validTimestamps[0];
    const resetMs = Math.max(0, windowMs - (now - oldestTimestamp));
    return { allowed: false, remaining: 0, resetMs };
  }

  if (!existing && ipRequestMap.size >= MAX_TRACKED_IPS) {
    pruneExpiredEntries(now, windowMs);
  }

  // บันทึก timestamp ของรอบนี้ (ลบแล้วใส่ใหม่เพื่ออัปเดตลำดับล่าสุดใน Map)
  validTimestamps.push(now);
  ipRequestMap.delete(normalizedIp);
  ipRequestMap.set(normalizedIp, { timestamps: validTimestamps });

  return {
    allowed: true,
    remaining: limit - validTimestamps.length,
    resetMs: windowMs,
  };
}