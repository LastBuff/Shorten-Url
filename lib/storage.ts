import { encodeBase62 } from '@/lib/base62';

export interface UrlRecord {
  id: number;
  code: string;
  originalUrl: string;
  createdAt: number;
}

interface StorageState {
  currentId: number;
  codeMap: Map<string, UrlRecord>;
}

// เริ่มที่ 1,000,000,000 เพื่อให้ได้รหัส Base62 ความยาว 6 ตัวอักษรตั้งแต่รายการแรก
const INITIAL_ID = 1_000_000_000;

const globalForStorage = globalThis as typeof globalThis & {
  __urlShortenerStorage?: StorageState;
};

const state: StorageState =
  globalForStorage.__urlShortenerStorage ??
  (globalForStorage.__urlShortenerStorage = {
    currentId: INITIAL_ID,
    codeMap: new Map<string, UrlRecord>(),
  });

export const db = {
  createUrl: (originalUrl: string): UrlRecord => {
    const id = ++state.currentId;
    const code = encodeBase62(id);
    const record: UrlRecord = {
      id,
      code,
      originalUrl,
      createdAt: Date.now(),
    };
    state.codeMap.set(code, record);
    return record;
  },

  findByCode: (code: string): UrlRecord | null => state.codeMap.get(code) ?? null,
};