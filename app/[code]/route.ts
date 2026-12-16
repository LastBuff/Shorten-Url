import { NextResponse } from 'next/server';
import { db } from '@/lib/storage';

const BASE62_CODE_PATTERN = /^[0-9a-zA-Z]{1,16}$/;

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;

  if (!BASE62_CODE_PATTERN.test(code)) {
    return new NextResponse('Short link not found or expired', { status: 404 });
  }

  const record = db.findByCode(code);
  if (!record) {
    return new NextResponse('Short link not found or expired', { status: 404 });
  }

  let targetUrl: URL;
  try {
    targetUrl = new URL(record.originalUrl);
  } catch {
    return new NextResponse('Invalid destination URL', { status: 400 });
  }

  if (targetUrl.protocol !== 'http:' && targetUrl.protocol !== 'https:') {
    return new NextResponse('Invalid destination protocol', { status: 400 });
  }

  return NextResponse.redirect(targetUrl, { status: 302 });
}