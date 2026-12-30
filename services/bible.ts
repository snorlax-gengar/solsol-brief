import AsyncStorage from '@react-native-async-storage/async-storage';
import BOOK_INDEX from '@/assets/bible/index.json';
import { BOOK_LOADERS, BookText } from '@/constants/bibleBooks';

/**
 * 성경전서 개역한글판(대한성서공회, 1961). 저작권 보호기간이 끝난 본문이며
 * 글자를 바꾸지 않고 그대로 보여 준다. 데이터 출처와 교정 내역은 PROGRESS.md 참고.
 */
export const BIBLE_ATTRIBUTION =
  '성경전서 개역한글판 (대한성서공회, 1961) · 저작권 보호기간 만료';

export interface BibleBook {
  book: number;
  code: string;
  name: string;
  /** 장별 절 개수 */
  chapters: number[];
}

export const BIBLE_BOOKS: BibleBook[] = BOOK_INDEX as BibleBook[];
export const OLD_TESTAMENT_COUNT = 39;

export interface ChapterRef {
  book: number;
  chapter: number;
}

/** 창세기 1장부터 요한계시록 끝장까지 이어 붙인 장 목록 (스와이프 순서) */
export const ALL_CHAPTERS: ChapterRef[] = BIBLE_BOOKS.flatMap((b) =>
  b.chapters.map((_, i) => ({ book: b.book, chapter: i + 1 })),
);

const chapterStart = new Map<number, number>();
{
  let offset = 0;
  for (const b of BIBLE_BOOKS) {
    chapterStart.set(b.book, offset);
    offset += b.chapters.length;
  }
}

export function getBook(book: number): BibleBook {
  return BIBLE_BOOKS[book - 1];
}

export function chapterIndexOf(ref: ChapterRef): number {
  const book = BIBLE_BOOKS[ref.book - 1];
  if (!book) return 0;
  const chapter = Math.min(Math.max(1, ref.chapter), book.chapters.length);
  return (chapterStart.get(ref.book) ?? 0) + chapter - 1;
}

const bookCache = new Map<number, BookText>();

export function getChapterVerses(ref: ChapterRef): string[] {
  let text = bookCache.get(ref.book);
  if (!text) {
    const loader = BOOK_LOADERS[ref.book];
    if (!loader) return [];
    text = loader();
    bookCache.set(ref.book, text);
  }
  return text.chapters[ref.chapter - 1] ?? [];
}

/** 선택한 절 번호들을 '요한복음 3:16-18, 20' 형태로 만든다 */
export function formatReference(ref: ChapterRef, verses: number[]): string {
  const sorted = [...new Set(verses)].sort((a, b) => a - b);
  const parts: string[] = [];
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j += 1;
    parts.push(i === j ? `${sorted[i]}` : `${sorted[i]}-${sorted[j]}`);
    i = j + 1;
  }
  return `${getBook(ref.book).name} ${ref.chapter}:${parts.join(', ')}`;
}

export function getPassage(
  ref: ChapterRef,
  verses: number[],
): { reference: string; text: string } {
  const all = getChapterVerses(ref);
  const sorted = [...new Set(verses)].sort((a, b) => a - b);
  return {
    reference: formatReference(ref, sorted),
    text: sorted
      .map((v) => all[v - 1])
      .filter(Boolean)
      .join(' '),
  };
}

// ---- 읽던 위치 / 글자 크기 ----

const POSITION_KEY = '@solsol_bible_position';
const FONT_SIZE_KEY = '@solsol_bible_font_size';

export const BIBLE_FONT_SIZES = [15, 17, 19, 21, 24, 27] as const;
export const DEFAULT_FONT_SIZE = 17;

export interface BibleSettings {
  position: ChapterRef;
  fontSize: number;
}

function isValidRef(value: unknown): value is ChapterRef {
  if (!value || typeof value !== 'object') return false;
  const { book, chapter } = value as ChapterRef;
  const info = BIBLE_BOOKS[book - 1];
  return (
    Number.isInteger(book) &&
    Number.isInteger(chapter) &&
    !!info &&
    chapter >= 1 &&
    chapter <= info.chapters.length
  );
}

export async function loadBibleSettings(): Promise<BibleSettings> {
  const fallback: BibleSettings = {
    position: { book: 1, chapter: 1 },
    fontSize: DEFAULT_FONT_SIZE,
  };
  try {
    const [[, pos], [, size]] = await AsyncStorage.multiGet([
      POSITION_KEY,
      FONT_SIZE_KEY,
    ]);
    const parsed = pos ? JSON.parse(pos) : null;
    const fontSize = Number(size);
    return {
      position: isValidRef(parsed) ? parsed : fallback.position,
      fontSize: (BIBLE_FONT_SIZES as readonly number[]).includes(fontSize)
        ? fontSize
        : fallback.fontSize,
    };
  } catch {
    return fallback;
  }
}

export async function saveBiblePosition(ref: ChapterRef): Promise<void> {
  try {
    await AsyncStorage.setItem(
      POSITION_KEY,
      JSON.stringify({ book: ref.book, chapter: ref.chapter }),
    );
  } catch {
    // 위치 저장 실패는 읽기에 지장이 없으므로 무시한다.
  }
}

export async function saveBibleFontSize(size: number): Promise<void> {
  try {
    await AsyncStorage.setItem(FONT_SIZE_KEY, String(size));
  } catch {
    // 무시
  }
}
