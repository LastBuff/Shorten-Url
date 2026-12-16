'use client';

import { useEffect, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';

export interface ShortenResultData {
  shortUrl: string;
  code: string;
  originalUrl?: string;
  remainingRequests?: number;
}

interface ShortenResultProps {
  result: ShortenResultData;
}

export default function ShortenResult({ result }: ShortenResultProps) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const qrRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }

    try {
      await navigator.clipboard.writeText(result.shortUrl);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('error');
    }

    copyTimerRef.current = setTimeout(() => {
      setCopyStatus('idle');
      copyTimerRef.current = null;
    }, 2000);
  };

  const handleDownloadQR = () => {
    const canvas = qrRef.current?.querySelector('canvas');
    if (!canvas) return;

    const pngUrl = canvas.toDataURL('image/png');
    const downloadLink = document.createElement('a');
    downloadLink.href = pngUrl;
    downloadLink.download = `qr-${result.code}.png`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
  };

  return (
    <div className="p-4 bg-slate-800/80 border border-slate-700 rounded-lg space-y-4">
      <div className="space-y-2">
        <p className="text-xs text-slate-400 font-semibold uppercase">ลิงก์ของคุณพร้อมแล้ว:</p>
        <div className="flex items-center gap-2">
          <input
            readOnly
            aria-label="Shortened URL"
            value={result.shortUrl}
            className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-sm font-mono text-blue-400"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-xs rounded text-white transition min-w-[75px]"
          >
            {copyStatus === 'copied'
              ? 'คัดลอกแล้ว'
              : copyStatus === 'error'
                ? 'คัดลอกไม่ได้'
                : 'Copy'}
          </button>
        </div>
      </div>

      {/* ส่วนแสดง QR Code */}
      <div className="flex flex-col items-center justify-center p-4 bg-slate-900/60 border border-slate-700/60 rounded-lg space-y-3">
        <div ref={qrRef} className="p-2.5 bg-white rounded-lg shadow-sm">
          <QRCodeCanvas
            value={result.shortUrl}
            size={140}
            level="M"
          />
        </div>
        <button
          type="button"
          onClick={handleDownloadQR}
          className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-xs font-medium rounded text-slate-200 transition"
        >
          ดาวน์โหลด QR Code (.png)
        </button>
      </div>

      <div className="pt-2 flex justify-between items-center text-xs text-slate-400 border-t border-slate-700/60">
        <div className="flex items-center gap-3">
          <span>รหัส: {result.code}</span>
          {typeof result.remainingRequests === 'number' && (
            <span className="text-slate-500">
              เหลือโควต้า: {result.remainingRequests} ครั้ง/นาที
            </span>
          )}
        </div>
        <a
          href={result.shortUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-400 hover:text-blue-300 transition"
        >
          เปิดลิงก์ ↗
        </a>
      </div>
    </div>
  );
}
