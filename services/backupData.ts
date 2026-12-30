import type { DiaryEntry } from '@/services/storage';
import {
  highlightFingerprint,
  HighlightRecords,
  mergeHighlightRecords,
  parseHighlightRecords,
} from '@/services/highlightData';
import { getKSTDateString } from '@/utils/date';
import { isValidDateString } from '@/utils/validDate';

/** iCloud 백업과 내보내기 파일이 같이 쓰는 형식 */
export interface BackupData {
  app: 'solsol-faith-diary';
  version: 1;
  exportedAt: string;
  startDate: string | null;
  entries: DiaryEntry[];
  /** 지운 일기의 날짜 → 지운 시각. 다른 곳의 백업과 합칠 때 되살아나지 않게 한다. */
  deletedDates: Record<string, string>;
  /** 성경 형광펜. 예전 백업 파일에는 없다 */
  highlights?: HighlightRecords;
}

export type BackupContent = Pick<
  BackupData,
  'startDate' | 'entries' | 'deletedDates' | 'highlights'
>;

function isValidEntry(value: unknown): value is DiaryEntry {
  if (!value || typeof value !== 'object') return false;
  const e = value as Record<string, unknown>;
  return (
    typeof e.id === 'string' &&
    isValidDateString(e.date) &&
    typeof e.verse === 'string' &&
    typeof e.content === 'string' &&
    typeof e.createdAt === 'string' &&
    typeof e.updatedAt === 'string'
  );
}

export function toBackupData(content: BackupContent): BackupData {
  return {
    app: 'solsol-faith-diary',
    version: 1,
    exportedAt: new Date().toISOString(),
    ...content,
  };
}

/**
 * 백업 파일을 읽는다. 형식이 맞지 않으면 예외를 던지고,
 * 일부 일기만 손상됐으면 그것만 빼고 읽는다.
 */
export function parseBackup(text: string): {
  data: BackupData;
  skipped: number;
} {
  const raw: unknown = JSON.parse(text);
  if (
    !raw ||
    typeof raw !== 'object' ||
    (raw as { app?: unknown }).app !== 'solsol-faith-diary' ||
    !Array.isArray((raw as { entries?: unknown }).entries)
  ) {
    throw new Error('솔솔믿음 백업 파일이 아니에요.');
  }
  const r = raw as Record<string, unknown>;
  const allEntries = r.entries as unknown[];
  const entries = allEntries.filter(isValidEntry);

  const deletedDates: Record<string, string> = {};
  if (r.deletedDates && typeof r.deletedDates === 'object') {
    for (const [date, at] of Object.entries(r.deletedDates)) {
      if (isValidDateString(date) && typeof at === 'string') deletedDates[date] = at;
    }
  }

  return {
    data: {
      app: 'solsol-faith-diary',
      version: 1,
      exportedAt: typeof r.exportedAt === 'string' ? r.exportedAt : '',
      startDate: isValidDateString(r.startDate) ? r.startDate : null,
      entries,
      deletedDates,
      highlights: parseHighlightRecords(r.highlights),
    },
    skipped: allEntries.length - entries.length,
  };
}

/**
 * 두 백업을 합친다. 날짜마다 더 나중에 수정한 일기를 남기고,
 * 그보다 나중에 지운 기록이 있으면 지운 상태를 따른다.
 * 순서를 바꿔 합쳐도 결과가 같다.
 */
export function mergeBackups(a: BackupContent, b: BackupContent): BackupContent {
  const deletedDates: Record<string, string> = { ...a.deletedDates };
  for (const [date, at] of Object.entries(b.deletedDates)) {
    if (!deletedDates[date] || at > deletedDates[date]) deletedDates[date] = at;
  }

  const byDate = new Map<string, DiaryEntry>();
  for (const entry of [...a.entries, ...b.entries]) {
    const current = byDate.get(entry.date);
    if (
      !current ||
      entry.updatedAt > current.updatedAt ||
      (entry.updatedAt === current.updatedAt && entry.id > current.id)
    ) {
      byDate.set(entry.date, entry);
    }
  }

  const entries = [...byDate.values()]
    .filter((entry) => {
      const deletedAt = deletedDates[entry.date];
      return !deletedAt || entry.updatedAt > deletedAt;
    })
    .sort((x, y) => y.date.localeCompare(x.date));

  const starts = [a.startDate, b.startDate].filter(
    (d): d is string => d !== null,
  );
  const startDate = starts.length > 0 ? starts.sort()[0] : null;

  return {
    startDate,
    entries,
    deletedDates,
    highlights: mergeHighlightRecords(a.highlights ?? {}, b.highlights ?? {}),
  };
}

/** 파일의 형광펜은 이 기기에 기록이 없는 절에만 더한다 */
export function addMissingHighlights(
  local: HighlightRecords,
  incoming: HighlightRecords,
): { records: HighlightRecords; added: number } {
  const records = { ...local };
  let added = 0;
  for (const [key, record] of Object.entries(incoming)) {
    if (records[key] || !record.c) continue;
    records[key] = record;
    added += 1;
  }
  return { records, added };
}

/**
 * 파일에서 가져올 때 쓴다. 이 기기에 없는 날짜의 일기만 더하고,
 * 이미 있는 일기와 삭제 기록은 파일 내용과 상관없이 그대로 둔다.
 * 다른 사람이 준 파일이나 조작된 파일로 일기가 지워지거나 바뀌지 않게 하기 위해서다.
 */
export function addMissingEntries(
  local: BackupContent,
  incoming: DiaryEntry[],
  now: Date = new Date(),
): { content: BackupContent; added: DiaryEntry[] } {
  const nowIso = now.toISOString();
  const localDates = new Set(local.entries.map((e) => e.date));
  const added: DiaryEntry[] = [];
  const usedIds = new Set(local.entries.map((e) => e.id));
  const today = getKSTDateString(now);
  for (const entry of incoming) {
    if (localDates.has(entry.date)) continue;
    // 아직 오지 않은 날의 일기는 앱에서 만들 수 없다.
    if (entry.date > today) continue;
    // 미래 시각이면 다른 기기의 수정보다 늘 앞서게 되므로 지금 시각으로 맞춘다.
    const updatedAt = entry.updatedAt > nowIso ? nowIso : entry.updatedAt;
    const createdAt = entry.createdAt > nowIso ? nowIso : entry.createdAt;
    // 이 기기에서 그 뒤에 지운 일기라면 지운 상태를 따른다.
    const deletedAt = local.deletedDates[entry.date];
    if (deletedAt && deletedAt >= updatedAt) continue;
    // ID가 겹치면 하나를 지울 때 함께 지워지므로 새 ID를 준다.
    let id = entry.id;
    for (let n = 1; usedIds.has(id); n += 1) id = `${entry.id}_${entry.date}_${n}`;
    usedIds.add(id);
    added.push({ ...entry, id, createdAt, updatedAt });
    localDates.add(entry.date);
  }

  const dates = [
    ...(local.startDate ? [local.startDate] : []),
    ...added.map((e) => e.date),
  ].sort();
  return {
    content: {
      startDate: dates[0] ?? null,
      entries: [...local.entries, ...added].sort((x, y) =>
        y.date.localeCompare(x.date),
      ),
      deletedDates: local.deletedDates,
      highlights: local.highlights,
    },
    added,
  };
}

function fingerprint(content: BackupContent): string {
  const entries = [...content.entries]
    .sort((x, y) => x.date.localeCompare(y.date))
    .map((e) => `${e.date}|${e.id}|${e.updatedAt}`);
  const deleted = Object.entries(content.deletedDates).sort(([x], [y]) =>
    x.localeCompare(y),
  );
  return JSON.stringify([
    content.startDate,
    entries,
    deleted,
    highlightFingerprint(content.highlights),
  ]);
}

export function isSameContent(a: BackupContent, b: BackupContent): boolean {
  return fingerprint(a) === fingerprint(b);
}
