'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { QRCodeCanvas } from 'qrcode.react';

interface SecretResultProps {
  result: {
    shortUrl: string;
    code: string;
  };
}

export default function SecretResult({ result }: SecretResultProps) {
  const [copied, setCopied] = useState(false);
  const qrRef = useRef<HTMLDivElement>(null);

  const handleCopy = () => {
    navigator.clipboard.writeText(result.shortUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
            value={result.shortUrl}
            className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-sm font-mono text-blue-400"
          />
          <button
            onClick={handleCopy}
            className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-xs rounded text-white transition min-w-[55px]"
          >
            {copied ? 'คัดลอกแล้ว' : 'Copy'}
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
        <span>รหัส: {result.code}</span>
        <Link
          href={`/${result.code}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-400 hover:text-blue-300 transition"
        >
          เปิดลิงก์ ↗
        </Link>
      </div>
    </div>
  );
}