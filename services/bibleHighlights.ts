import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ChapterRef } from '@/services/bible';
import { HighlightRecords, parseHighlightRecords } from '@/services/highlightData';

/** 형광펜 색. 키는 저장값이라 바꾸지 않는다 */
export const HIGHLIGHT_COLORS = {
  yellow: { fill: '#FFF0A3', darkFill: '#5A4E12', dot: '#F5D53D', label: '노랑' },
  green: { fill: '#D8F0C6', darkFill: '#29491F', dot: '#7CC45A', label: '초록' },
  pink: { fill: '#FBD5DE', darkFill: '#5A2A37', dot: '#EE7F9A', label: '분홍' },
  blue: { fill: '#D3E7FA', darkFill: '#1F3F5E', dot: '#5FA3E6', label: '파랑' },
} as const;

export type HighlightColor = keyof typeof HIGHLIGHT_COLORS;
export const HIGHLIGHT_COLOR_KEYS = Object.keys(
  HIGHLIGHT_COLORS,
) as HighlightColor[];

/** '책:장:절' → 색 */
export type HighlightMap = Record<string, HighlightColor>;

const KEY = '@solsol_bible_highlights';

export function highlightKey(ref: ChapterRef, verse: number): string {
  return `${ref.book}:${ref.chapter}:${verse}`;
}

function isColor(value: unknown): value is HighlightColor {
  return typeof value === 'string' && value in HIGHLIGHT_COLORS;
}

const TIMES_KEY = '@solsol_bible_highlight_times';
/** 시각을 저장하기 전에 칠한 형광펜의 시각 */
const UNKNOWN_TIME = '1970-01-01T00:00:00.000Z';

function parseObject(raw: string | null): Record<string, unknown> {
  if (!raw) return {};
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object') throw new Error('Stored highlights are broken');
  return parsed as Record<string, unknown>;
}

/** 읽기에 실패하면 예외를 던진다. 빈 값으로 처리하면 기존 형광펜을 덮어쓸 수 있다 */
export async function readHighlightRecords(): Promise<HighlightRecords> {
  const colors = parseObject(await AsyncStorage.getItem(KEY));
  const times = parseObject(await AsyncStorage.getItem(TIMES_KEY));
  const records: HighlightRecords = {};
  for (const key of new Set([...Object.keys(colors), ...Object.keys(times)])) {
    const color = colors[key];
    const at = times[key];
    records[key] = {
      c: isColor(color) ? color : '',
      at: typeof at === 'string' ? at : UNKNOWN_TIME,
    };
  }
  return parseHighlightRecords(records);
}

export async function writeHighlightRecords(records: HighlightRecords): Promise<void> {
  const colors: HighlightMap = {};
  const times: Record<string, string> = {};
  for (const [key, { c, at }] of Object.entries(records)) {
    if (isColor(c)) colors[key] = c;
    times[key] = at;
  }
  // 시각을 먼저 써야 중간에 실패해도 지운 형광펜이 옛 시각으로 되살아나지 않는다.
  await AsyncStorage.setItem(TIMES_KEY, JSON.stringify(times));
  await AsyncStorage.setItem(KEY, JSON.stringify(colors));
}

function toMap(records: HighlightRecords): HighlightMap {
  const map: HighlightMap = {};
  for (const [key, { c }] of Object.entries(records)) {
    if (isColor(c)) map[key] = c;
  }
  return map;
}

/** 읽지 못하면 null */
export async function loadHighlights(): Promise<HighlightMap | null> {
  try {
    return toMap(await readHighlightRecords());
  } catch (error) {
    console.warn('[bible] Failed to load highlights:', error);
    return null;
  }
}

/**
 * 선택한 절들에 색을 칠하거나(color) 지운다(null). 저장된 것을 읽어 바꾼 절만 고친다.
 * 저장소 작업 순서를 지키도록 services/storage의 대기열 안에서 부른다.
 */
export async function applyHighlightToStore(
  ref: ChapterRef,
  verses: number[],
  color: HighlightColor | null,
  now: Date = new Date(),
): Promise<HighlightMap> {
  const records = await readHighlightRecords();
  for (const verse of verses) {
    records[highlightKey(ref, verse)] = { c: color ?? '', at: now.toISOString() };
  }
  await writeHighlightRecords(records);
  return toMap(records);
}
