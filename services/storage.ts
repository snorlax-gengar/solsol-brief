import AsyncStorage from '@react-native-async-storage/async-storage';
import { BIBLE_VERSES, formatVerse } from '@/constants/verses';
import {
  addDays,
  calculateDaysSinceStart,
  getKSTDateString,
} from '@/utils/date';
import { getTreeStage, TreeStage } from '@/utils/tree';
import { updateHomeWidget } from '@/services/widget';
import {
  addMissingEntries,
  addMissingHighlights,
  BackupContent,
  isSameContent,
  mergeBackups,
} from '@/services/backupData';
import {
  applyHighlightToStore,
  HighlightColor,
  HighlightMap,
  readHighlightRecords,
  writeHighlightRecords,
} from '@/services/bibleHighlights';
import type { HighlightRecords } from '@/services/highlightData';
import type { ChapterRef } from '@/services/bible';
import { clearDrafts, saveDraft } from '@/services/draft';

export interface DiaryEntry {
  id: string;
  date: string; // 'YYYY-MM-DD'
  verse: string;
  content: string;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

export interface WidgetSnapshot {
  startDate: string; // 'YYYY-MM-DD'
  daysSinceStart: number; // D+N
  totalFruits: number;
  treeStage: TreeStage;
  hasWrittenToday: boolean;
  lastUpdated: string; // ISO timestamp
}

export const STORAGE_KEYS = {
  DIARIES: '@solsol_diary_entries',
  START_DATE: '@solsol_start_date',
  WIDGET_SNAPSHOT: '@solsol_widget_snapshot',
  DELETED_DATES: '@solsol_deleted_dates',
} as const;

/**
 * 읽기-수정-쓰기 작업이 겹치면 나중 작업이 앞선 변경을 덮어쓸 수 있으므로
 * 모든 저장소 작업을 요청 순서대로 하나씩 실행한다.
 */
let operationQueue: Promise<unknown> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const result = operationQueue.then(task);
  operationQueue = result.catch(() => undefined);
  return result;
}

function generateId(): string {
  return `diary_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function sortEntriesDesc(entries: DiaryEntry[]): DiaryEntry[] {
  return [...entries].sort((a, b) => {
    if (a.date !== b.date) {
      return b.date.localeCompare(a.date);
    }
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

async function persistDiaries(entries: DiaryEntry[]): Promise<DiaryEntry[]> {
  const sorted = sortEntriesDesc(entries);
  await AsyncStorage.setItem(STORAGE_KEYS.DIARIES, JSON.stringify(sorted));
  return sorted;
}

/**
 * 저장된 일기 전체를 읽는다.
 * 읽기에 실패하면 빈 배열 대신 예외를 던진다. 빈 배열로 처리하면
 * 다음 저장 때 기존 일기가 모두 덮어써지기 때문이다.
 */
export async function getAllDiaries(): Promise<DiaryEntry[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.DIARIES);
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error('Stored diaries are not an array');
  }
  return sortEntriesDesc(parsed as DiaryEntry[]);
}

async function getDeletedDates(): Promise<Record<string, string>> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.DELETED_DATES);
  return raw ? (JSON.parse(raw) as Record<string, string>) : {};
}

async function markDeleted(dates: string[]): Promise<void> {
  if (dates.length === 0) return;
  const deleted = await getDeletedDates();
  const now = new Date().toISOString();
  for (const date of dates) deleted[date] = now;
  await AsyncStorage.setItem(STORAGE_KEYS.DELETED_DATES, JSON.stringify(deleted));
}

async function readBackupContent(): Promise<BackupContent> {
  const entries = await getAllDiaries();
  return {
    entries,
    deletedDates: await getDeletedDates(),
    highlights: await readHighlightRecords(),
    startDate: entries.length > 0 ? await getOrInitStartDate(entries) : null,
  };
}

/** 백업(iCloud, 내보내기)에 담을 현재 상태 */
export function getBackupContent(): Promise<BackupContent> {
  return enqueue(readBackupContent);
}

/**
 * 다른 곳의 백업을 이 기기 기록과 합친다. 합친 결과를 돌려주고,
 * 이 기기 기록이 바뀌었으면 저장한 뒤 위젯 스냅샷도 갱신한다.
 */
export function mergeBackupIntoLocal(remote: BackupContent): Promise<{
  merged: BackupContent;
  changed: boolean;
  added: number;
}> {
  return enqueue(async () => {
    const local = await readBackupContent();
    const merged = mergeBackups(local, remote);
    const changed = !isSameContent(local, merged);
    if (changed) {
      await persistDiaries(merged.entries);
      await writeHighlightRecords(merged.highlights ?? {});
      await AsyncStorage.setItem(
        STORAGE_KEYS.DELETED_DATES,
        JSON.stringify(merged.deletedDates),
      );
      if (merged.startDate) {
        await AsyncStorage.setItem(STORAGE_KEYS.START_DATE, merged.startDate);
      }
      await syncWidgetSnapshot(merged.entries);
    }
    const localDates = new Set(local.entries.map((e) => e.date));
    const added = merged.entries.filter((e) => !localDates.has(e.date)).length;
    return { merged, changed, added };
  });
}

/** 파일에서 가져온 일기 중 이 기기에 없는 날짜만 더한다. */
export function addEntriesFromFile(
  incoming: DiaryEntry[],
  incomingHighlights: HighlightRecords = {},
): Promise<{ added: number }> {
  return enqueue(async () => {
    const local = await readBackupContent();
    const { content, added } = addMissingEntries(local, incoming);
    if (added.length > 0) {
      await persistDiaries(content.entries);
      if (content.startDate) {
        await AsyncStorage.setItem(STORAGE_KEYS.START_DATE, content.startDate);
      }
      await syncWidgetSnapshot(content.entries);
    }
    const marks = addMissingHighlights(local.highlights ?? {}, incomingHighlights);
    if (marks.added > 0) await writeHighlightRecords(marks.records);
    return { added: added.length };
  });
}

/** 형광펜 칠하기·지우기. 일기 저장·백업 병합과 겹치지 않게 같은 대기열을 쓴다 */
export function saveHighlight(
  ref: ChapterRef,
  verses: number[],
  color: HighlightColor | null,
): Promise<HighlightMap> {
  return enqueue(() => applyHighlightToStore(ref, verses, color));
}

export async function getDiaryById(id: string): Promise<DiaryEntry | null> {
  const entries = await getAllDiaries();
  return entries.find((e) => e.id === id) ?? null;
}

export async function getDiaryByDate(date: string): Promise<DiaryEntry | null> {
  const entries = await getAllDiaries();
  return entries.find((e) => e.date === date) ?? null;
}

export async function getOrInitStartDate(
  entries?: DiaryEntry[],
): Promise<string> {
  const today = getKSTDateString();
  const list = entries ?? (await getAllDiaries());
  const storedStartDate = await AsyncStorage.getItem(STORAGE_KEYS.START_DATE);

  let startDate = storedStartDate || today;

  if (list.length > 0) {
    const earliestEntryDate = list.reduce(
      (min, item) => (item.date < min ? item.date : min),
      list[0].date,
    );
    if (earliestEntryDate < startDate) {
      startDate = earliestEntryDate;
    }
  }

  if (startDate !== storedStartDate) {
    await AsyncStorage.setItem(STORAGE_KEYS.START_DATE, startDate);
  }

  return startDate;
}

/**
 * Phase 2 네이티브 위젯 연동을 위해 별도 키(@solsol_widget_snapshot)로
 * 나무 상태 및 열매 요약을 자동 동기화한다.
 */
export async function syncWidgetSnapshot(
  entries?: DiaryEntry[],
): Promise<WidgetSnapshot> {
  const list = entries ?? (await getAllDiaries());
  const today = getKSTDateString();
  const startDate = await getOrInitStartDate(list);
  const totalFruits = list.length;

  const snapshot: WidgetSnapshot = {
    startDate,
    daysSinceStart: calculateDaysSinceStart(startDate, today),
    totalFruits,
    treeStage: getTreeStage(totalFruits),
    hasWrittenToday: list.some((e) => e.date === today),
    lastUpdated: new Date().toISOString(),
  };

  // 일기 본문은 이미 저장된 뒤이므로, 스냅샷 쓰기 실패를 일기 저장 실패로 알리지 않는다.
  // 스냅샷은 다음 저장이나 앱 복귀 때 다시 동기화된다.
  try {
    await AsyncStorage.setItem(
      STORAGE_KEYS.WIDGET_SNAPSHOT,
      JSON.stringify(snapshot),
    );
  } catch (error) {
    console.warn('[storage] Failed to persist widget snapshot:', error);
  }
  void updateHomeWidget(snapshot);
  return snapshot;
}

/**
 * 일기 목록과 위젯 스냅샷을 함께 불러온다.
 * 자정이 지났을 수 있으므로 스냅샷은 매번 오늘 날짜 기준으로 다시 동기화한다.
 */
export function loadDiaryState(): Promise<{
  entries: DiaryEntry[];
  snapshot: WidgetSnapshot;
}> {
  return enqueue(async () => {
    const entries = await getAllDiaries();
    const snapshot = await syncWidgetSnapshot(entries);
    return { entries, snapshot };
  });
}

export interface SaveDiaryInput {
  id?: string;
  date: string;
  verse: string;
  content: string;
}

export function saveDiary(input: SaveDiaryInput): Promise<{
  entry: DiaryEntry;
  entries: DiaryEntry[];
  isNew: boolean;
  snapshot: WidgetSnapshot;
}> {
  return enqueue(async () => {
    const nowIso = new Date().toISOString();
    const existingList = await getAllDiaries();

    const existingIndex = existingList.findIndex(
      (item) => (input.id && item.id === input.id) || item.date === input.date,
    );

    let savedEntry: DiaryEntry;
    let isNew = false;

    if (existingIndex >= 0) {
      const prev = existingList[existingIndex];
      savedEntry = {
        ...prev,
        date: input.date,
        verse: input.verse.trim(),
        content: input.content.trim(),
        updatedAt: nowIso,
      };
      existingList[existingIndex] = savedEntry;
    } else {
      isNew = true;
      savedEntry = {
        id: generateId(),
        date: input.date,
        verse: input.verse.trim(),
        content: input.content.trim(),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      existingList.push(savedEntry);
    }

    const entries = await persistDiaries(existingList);
    const snapshot = await syncWidgetSnapshot(entries);

    return { entry: savedEntry, entries, isNew, snapshot };
  });
}

export function deleteDiary(id: string): Promise<{
  entries: DiaryEntry[];
  snapshot: WidgetSnapshot;
}> {
  return enqueue(async () => {
    const existingList = await getAllDiaries();
    const removed = existingList.filter((item) => item.id === id);
    const filtered = existingList.filter((item) => item.id !== id);
    const entries = await persistDiaries(filtered);
    await markDeleted(removed.map((item) => item.date));
    for (const item of removed) await saveDraft(item.date, null);

    // 모든 일기가 삭제되면 시작일을 오늘로 재설정할지 유지할지 결정:
    // 가장 이른 일기가 바뀌면 자연스럽게 유지/갱신
    if (entries.length === 0) {
      await AsyncStorage.setItem(STORAGE_KEYS.START_DATE, getKSTDateString());
    }

    const snapshot = await syncWidgetSnapshot(entries);
    return { entries, snapshot };
  });
}

const SAMPLE_REFLECTIONS = [
  '아침에 눈을 뜨며 작은 호흡 하나에도 감사할 수 있음이 큰 은혜임을 깨달았다. 분주한 하루 속에서도 마음을 고요히 지키고 싶다.',
  '예상치 못한 일정 변경으로 마음이 조급해졌지만, 잠시 멈춰 서서 기도하니 평안이 찾아왔다. 내 걸음을 인도하시는 분을 신뢰하자.',
  '오랜만에 연락 온 친구의 안부에 마음이 따뜻해졌다. 나도 누군가에게 작은 위로와 빛이 되는 하루를 살아가고 싶다.',
  '조금 지치고 무거운 마음이 들었던 저녁, 말씀을 다시 소리 내어 읽으며 새 힘을 얻었다. 내일 일은 내일에 맡기고 편히 쉬어야지.',
  '소소한 일상의 감사 세 가지를 떠올려 보았다. 따뜻한 차 한 잔, 맑은 하늘, 그리고 오늘도 나를 지켜주신 은혜에 감사한다.',
  '다른 사람과 비교하며 작아지던 마음을 내려놓았다. 나를 있는 모습 그대로 사랑하시는 주님 안에서 오늘도 담대히 걸어가자.',
  '말보다 따뜻한 눈빛과 경청이 더 큰 사랑임을 배운 하루였다. 성령의 열매인 온유와 오래 참음을 마음에 품고 싶다.',
];

/**
 * 프로토타입 테스트용: 샘플 일기 N개(기본 5개)를 빈 과거 날짜에 채워 넣어
 * 나무의 1~5단계 성장을 즉시 확인할 수 있도록 한다.
 */
export function seedSampleDiaries(count: number = 5): Promise<{
  entries: DiaryEntry[];
  snapshot: WidgetSnapshot;
}> {
  return enqueue(async () => {
    const existingList = await getAllDiaries();
    const usedDates = new Set(existingList.map((e) => e.date));
    const today = getKSTDateString();
    const nowIso = new Date().toISOString();

    let offset = 1;
    let added = 0;

    while (added < count && offset < 365) {
      const candidateDate = addDays(today, -offset);
      offset += 1;
      if (usedDates.has(candidateDate)) {
        continue;
      }

      const verse =
        BIBLE_VERSES[(existingList.length + added) % BIBLE_VERSES.length];
      const content =
        SAMPLE_REFLECTIONS[
          (existingList.length + added) % SAMPLE_REFLECTIONS.length
        ];

      existingList.push({
        id: generateId(),
        date: candidateDate,
        verse: formatVerse(verse),
        content,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      usedDates.add(candidateDate);
      added += 1;
    }

    const entries = await persistDiaries(existingList);
    const snapshot = await syncWidgetSnapshot(entries);
    return { entries, snapshot };
  });
}

/**
 * 프로토타입 테스트용: 모든 일기 및 시작일 초기화
 */
export function clearAllDiaries(): Promise<{
  entries: DiaryEntry[];
  snapshot: WidgetSnapshot;
}> {
  return enqueue(async () => {
    const today = getKSTDateString();
    // 백업과 합칠 때 되살아나지 않도록 지운 날짜를 남긴다.
    await markDeleted((await getAllDiaries()).map((item) => item.date));
    await AsyncStorage.multiRemove([
      STORAGE_KEYS.DIARIES,
      STORAGE_KEYS.START_DATE,
      STORAGE_KEYS.WIDGET_SNAPSHOT,
    ]);
    await AsyncStorage.setItem(STORAGE_KEYS.START_DATE, today);
    await clearDrafts();
    const snapshot = await syncWidgetSnapshot([]);
    return { entries: [], snapshot };
  });
}
