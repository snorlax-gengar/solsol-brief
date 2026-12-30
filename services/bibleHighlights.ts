import AsyncStorage from '@react-native-async-storage/async-storage';
import { ChapterRef } from '@/services/bible';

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

export async function loadHighlights(): Promise<HighlightMap> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const result: HighlightMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (/^\d+:\d+:\d+$/.test(k) && isColor(v)) result[k] = v;
    }
    return result;
  } catch {
    return {};
  }
}

/** 선택한 절들에 색을 칠하거나(color) 지운다(null). 새 맵을 돌려준다 */
export function applyHighlight(
  map: HighlightMap,
  ref: ChapterRef,
  verses: number[],
  color: HighlightColor | null,
): HighlightMap {
  const next = { ...map };
  for (const v of verses) {
    const k = highlightKey(ref, v);
    if (color) next[k] = color;
    else delete next[k];
  }
  return next;
}

export async function saveHighlights(map: HighlightMap): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(map));
  } catch {
    // 저장 실패 시 이번 실행 동안만 보인다
  }
}
