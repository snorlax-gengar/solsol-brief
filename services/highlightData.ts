/** 형광펜 백업 형식과 병합. 지운 것도 시각과 함께 남겨 다른 곳에서 되살아나지 않게 한다 */

export interface HighlightRecord {
  /** 색 이름. 빈 문자열이면 지운 상태 */
  c: string;
  /** 마지막으로 바꾼 시각 */
  at: string;
}

/** '책:장:절' → 기록 */
export type HighlightRecords = Record<string, HighlightRecord>;

const KEY_RE = /^\d{1,2}:\d{1,3}:\d{1,3}$/;
const COLOR_RE = /^(yellow|green|pink|blue|)$/;

export function parseHighlightRecords(value: unknown): HighlightRecords {
  const result: HighlightRecords = {};
  if (!value || typeof value !== 'object') return result;
  for (const [key, record] of Object.entries(value)) {
    if (!KEY_RE.test(key) || !record || typeof record !== 'object') continue;
    const { c, at } = record as Partial<HighlightRecord>;
    if (typeof c === 'string' && COLOR_RE.test(c) && typeof at === 'string') {
      result[key] = { c, at };
    }
  }
  return result;
}

/** 절마다 더 나중에 바꾼 상태를 남긴다. 순서를 바꿔 합쳐도 결과가 같다 */
export function mergeHighlightRecords(
  a: HighlightRecords,
  b: HighlightRecords,
): HighlightRecords {
  const result: HighlightRecords = { ...a };
  for (const [key, record] of Object.entries(b)) {
    const current = result[key];
    if (!current || record.at > current.at || (record.at === current.at && record.c > current.c)) {
      result[key] = record;
    }
  }
  return result;
}

export function highlightFingerprint(records: HighlightRecords = {}): string[] {
  return Object.keys(records)
    .sort()
    .map((key) => `${key}|${records[key].c}|${records[key].at}`);
}
