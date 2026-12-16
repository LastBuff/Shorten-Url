import { NextResponse } from 'next/server';
import { checkRateLimit } from '@/lib/rate-limiter';
import { db } from '@/lib/storage';

const MAX_URL_LENGTH = 2048;

function getClientIp(req: Request): string {
  // ใช้ header ที่ Reverse Proxy/CDN ตั้งค่าให้โดยตรงก่อนเพื่อลดความเสี่ยงการปลอม X-Forwarded-For
  const directIp =
    req.headers.get('cf-connecting-ip') ?? req.headers.get('x-real-ip');
  if (directIp && directIp.trim()) {
    return directIp.trim();
  }

  const forwardedFor = req.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const ips = forwardedFor
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
    if (ips.length > 0) {
      return ips[ips.length - 1];
    }
  }

  return '127.0.0.1';
}

function getBaseUrl(req: Request): string {
  const configuredUrl =
    process.env.APP_URL?.trim() || process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configuredUrl) {
    try {
      return new URL(configuredUrl).origin;
    } catch {
      // Fallback ไปใช้ origin ของ request หาก env ไม่ใช่ URL ที่ถูกต้อง
    }
  }

  return new URL(req.url).origin;
}

export async function POST(req: Request) {
  const ip = getClientIp(req);

  // 1. ตรวจสอบ Rate Limit (จำกัด 5 ครั้ง / 1 นาที ต่อ IP)
  const rateLimit = checkRateLimit(ip, 5, 60_000);
  if (!rateLimit.allowed) {
    const retryAfterSeconds = Math.max(1, Math.ceil(rateLimit.resetMs / 1000));
    return NextResponse.json(
      {
        error: 'Too Many Requests',
        message: `ยิงคำขอถี่เกินไป กรุณารออีก ${retryAfterSeconds} วินาที`,
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(retryAfterSeconds),
        },
      }
    );
  }

  // 2. อ่านและตรวจสอบ JSON Body
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: 'รูปแบบข้อมูล JSON ไม่ถูกต้อง' },
      { status: 400 }
    );
  }

  if (
    !body ||
    typeof body !== 'object' ||
    typeof (body as { url?: unknown }).url !== 'string'
  ) {
    return NextResponse.json(
      { error: 'กรุณาระบุ URL ที่ต้องการย่อ' },
      { status: 400 }
    );
  }

  const trimmedUrl = (body as { url: string }).url.trim();
  if (!trimmedUrl) {
    return NextResponse.json(
      { error: 'กรุณาระบุ URL ที่ต้องการย่อ' },
      { status: 400 }
    );
  }

  if (trimmedUrl.length > MAX_URL_LENGTH) {
    return NextResponse.json(
      { error: `URL ยาวเกินกำหนด (สูงสุด ${MAX_URL_LENGTH} ตัวอักษร)` },
      { status: 400 }
    );
  }

  // 3. Validate รูปแบบและ Protocol ของ URL
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(trimmedUrl);
  } catch {
    return NextResponse.json(
      { error: 'รูปแบบ URL ไม่ถูกต้อง' },
      { status: 400 }
    );
  }

  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    return NextResponse.json(
      { error: 'รองรับเฉพาะ URL ที่ขึ้นต้นด้วย http:// หรือ https:// เท่านั้น' },
      { status: 400 }
    );
  }

  const baseUrl = getBaseUrl(req);
  if (parsedUrl.origin === baseUrl) {
    return NextResponse.json(
      { error: 'ไม่สามารถย่อลิงก์ของโดเมนนี้ซ้ำได้' },
      { status: 400 }
    );
  }

  // 4. ออกรหัสด้วย Base62 และบันทึกลง Storage แบบ Atomic
  const record = db.createUrl(parsedUrl.toString());

  return NextResponse.json(
    {
      code: record.code,
      shortUrl: `${baseUrl}/${record.code}`,
      originalUrl: record.originalUrl,
      remainingRequests: rateLimit.remaining,
    },
    { status: 201 }
  );
}