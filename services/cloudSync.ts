import AsyncStorage from '@react-native-async-storage/async-storage';
import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';
import { SolsolICloud } from '@/modules/solsol-icloud';
import {
  BackupContent,
  isSameContent,
  mergeBackups,
  parseBackup,
  toBackupData,
} from '@/services/backupData';
import { getBackupContent, mergeBackupIntoLocal } from '@/services/storage';

/**
 * - checking: 재설치 직후 iCloud에 예전 백업이 있는지 아직 확인 중 (이때는 쓰지 않음)
 * - ok: iCloud에 올라감
 * - uploading: 기기에는 저장했고 iCloud로 올리는 중
 * - noAccount / unavailable / quota: 백업되지 않는 상태 (사용자에게 안내)
 * - error: 일시적인 문제. 다음 동기화 때 다시 시도
 * - unsupported: Android, Expo Go, 웹
 */
export type CloudState =
  | 'checking'
  | 'ok'
  | 'uploading'
  | 'noAccount'
  | 'unavailable'
  | 'quota'
  | 'error'
  | 'unsupported';

export interface CloudStatus {
  state: CloudState;
  /** 마지막으로 iCloud 업로드까지 확인된 시각 */
  lastBackedUpAt: string | null;
}

export const BACKUP_FILE_NAME = 'solsol-diary-backup.json';
const STATUS_KEY = '@solsol_cloud_status';
/** 이 설치에서 iCloud 백업이 있는지(또는 없는지) 확실히 확인했는지 */
const CONFIRMED_KEY = '@solsol_cloud_confirmed';

/**
 * 재설치 직후에는 iCloud 파일 목록이 늦게 도착해 '없음'으로 보일 수 있다.
 * 이 시간 동안 여러 번 확인해도 없을 때만 정말 없다고 보고 새 백업을 만든다.
 */
export const NOT_FOUND_CONFIRM_MS = 60_000;
const NOT_FOUND_RETRY_MS = 15_000;
/** 올리는 중이면 이만큼 뒤에 업로드가 끝났는지 다시 본다 */
const UPLOAD_CHECK_MS = 20_000;
/** 계속 다시 보지 않는다. 그 뒤로는 일기를 바꾸거나 앱으로 돌아올 때 확인한다 */
export const MAX_UPLOAD_CHECKS = 6;
let uploadChecks = 0;
let firstNotFoundAt: number | null = null;

export const isCloudSupported =
  Platform.OS === 'ios' && !isRunningInExpoGo() && SolsolICloud !== null;

export async function loadCloudStatus(): Promise<CloudStatus> {
  if (!isCloudSupported) return { state: 'unsupported', lastBackedUpAt: null };
  try {
    const raw = await AsyncStorage.getItem(STATUS_KEY);
    if (raw) return JSON.parse(raw) as CloudStatus;
  } catch (error) {
    console.warn('[cloud] Failed to read status:', error);
  }
  // 저장된 상태가 없으면 새로 설치한 것이다. 예전 백업을 확인하기 전이므로 '확인 중'으로 둔다.
  return { state: 'checking', lastBackedUpAt: null };
}

async function saveStatus(
  state: CloudState,
  previous: CloudStatus,
): Promise<CloudStatus> {
  const status: CloudStatus = {
    state,
    lastBackedUpAt:
      state === 'ok' ? new Date().toISOString() : previous.lastBackedUpAt,
  };
  await AsyncStorage.setItem(STATUS_KEY, JSON.stringify(status)).catch(
    () => undefined,
  );
  return status;
}

export interface SyncResult {
  status: CloudStatus;
  /** iCloud에서 가져온 내용으로 이 기기의 일기가 바뀌었는지 */
  localChanged: boolean;
  /** 이 기기에 있는 일기 수 (백업 안내를 띄울지 정할 때 쓴다) */
  entryCount: number;
  /** iCloud에서 새로 가져온 일기 수 */
  restored?: number;
  /** 이만큼 뒤에 다시 동기화해야 한다 */
  retryInMs?: number;
}

async function countEntries(): Promise<number> {
  try {
    return (await getBackupContent()).entries.length;
  } catch {
    return 0;
  }
}

async function runSync(): Promise<SyncResult> {
  const previous = await loadCloudStatus();
  const iCloud = SolsolICloud;
  if (!iCloud || !isCloudSupported) {
    return { status: previous, localChanged: false, entryCount: 0 };
  }

  try {
    const account = await iCloud.getAccountStatus();
    if (account !== 'available') {
      return {
        status: await saveStatus(account, previous),
        localChanged: false,
        entryCount: await countEntries(),
      };
    }

    // iCloud에 있는지 확실히 알기 전에는 절대 쓰지 않는다.
    // 재설치 직후 빈 기록이나 새 일기 몇 개로 백업을 덮어쓰는 일을 막기 위해서다.
    const read = await iCloud.readFile(BACKUP_FILE_NAME);
    let remote: BackupContent | null = null;
    let hasConflicts = false;
    if (read.found) {
      remote = parseBackup(read.contents).data;
      // 두 기기에서 동시에 바뀐 버전이 있으면 모두 합친다.
      for (const conflict of read.conflicts ?? []) {
        try {
          remote = mergeBackups(remote, parseBackup(conflict).data);
          hasConflicts = true;
        } catch (error) {
          console.warn('[cloud] Skipped unreadable conflict version:', error);
        }
      }
      firstNotFoundAt = null;
      await AsyncStorage.setItem(CONFIRMED_KEY, '1');
    } else if ((await AsyncStorage.getItem(CONFIRMED_KEY)) !== '1') {
      const now = Date.now();
      firstNotFoundAt ??= now;
      if (now - firstNotFoundAt < NOT_FOUND_CONFIRM_MS) {
        return {
          status: await saveStatus('checking', previous),
          localChanged: false,
          entryCount: await countEntries(),
          retryInMs: NOT_FOUND_RETRY_MS,
        };
      }
      // 1분 넘게 여러 번 확인해도 없으면 정말 처음 쓰는 것으로 본다.
      await AsyncStorage.setItem(CONFIRMED_KEY, '1');
    }

    let merged: BackupContent;
    let localChanged = false;
    let restored = 0;
    if (remote) {
      const result = await mergeBackupIntoLocal(remote);
      merged = result.merged;
      localChanged = result.changed;
      restored = result.added;
    } else {
      merged = await getBackupContent();
    }

    const hasNothing =
      merged.entries.length === 0 &&
      Object.keys(merged.deletedDates).length === 0 &&
      Object.keys(merged.highlights ?? {}).length === 0;
    if (!remote && hasNothing) {
      return { status: await saveStatus('ok', previous), localChanged, entryCount: 0 };
    }

    if (!remote || hasConflicts || !isSameContent(remote, merged)) {
      uploadChecks = 0;
      await iCloud.writeFile(
        BACKUP_FILE_NAME,
        JSON.stringify(toBackupData(merged)),
      );
      if (hasConflicts) {
        await iCloud.resolveConflicts(BACKUP_FILE_NAME);
      }
    }

    const upload = await iCloud.getUploadStatus(BACKUP_FILE_NAME);
    const state: CloudState =
      upload.error === 'quota'
        ? 'quota'
        : upload.error === 'unavailable'
          ? 'unavailable'
          : upload.uploaded
            ? 'ok'
            : 'uploading';
    uploadChecks = state === 'uploading' ? uploadChecks + 1 : 0;
    return {
      status: await saveStatus(state, previous),
      localChanged,
      entryCount: merged.entries.length,
      restored,
      retryInMs:
        state === 'uploading' && uploadChecks <= MAX_UPLOAD_CHECKS
          ? UPLOAD_CHECK_MS
          : undefined,
    };
  } catch (error) {
    console.warn('[cloud] Sync failed:', error);
    return {
      status: await saveStatus('error', previous),
      localChanged: false,
      entryCount: await countEntries(),
    };
  }
}

// 동기화가 겹치면 진행 중인 것이 끝난 뒤 한 번만 더 실행한다.
let running: Promise<SyncResult> | null = null;
let rerunRequested = false;

export function syncWithCloud(): Promise<SyncResult> {
  if (running) {
    rerunRequested = true;
    return running;
  }
  const run = async (): Promise<SyncResult> => {
    let result = await runSync();
    while (rerunRequested) {
      rerunRequested = false;
      const next = await runSync();
      result = {
        ...next,
        localChanged: result.localChanged || next.localChanged,
        restored: (result.restored ?? 0) + (next.restored ?? 0),
      };
    }
    return result;
  };
  running = run().finally(() => {
    running = null;
  });
  return running;
}
