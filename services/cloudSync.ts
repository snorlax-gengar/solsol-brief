import AsyncStorage from '@react-native-async-storage/async-storage';
import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';
import { SolsolICloud } from '@/modules/solsol-icloud';
import {
  BackupContent,
  isSameContent,
  parseBackup,
  toBackupData,
} from '@/services/backupData';
import { getBackupContent, mergeBackupIntoLocal } from '@/services/storage';

/**
 * - ok: iCloud에 올라감
 * - uploading: 기기에는 저장했고 iCloud로 올리는 중
 * - noAccount / unavailable / quota: 백업되지 않는 상태 (사용자에게 안내)
 * - error: 일시적인 문제. 다음 동기화 때 다시 시도
 * - unsupported: Android, Expo Go, 웹
 */
export type CloudState =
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
  return { state: 'uploading', lastBackedUpAt: null };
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
    // 재설치 직후 빈 기록으로 백업을 덮어쓰는 일을 막기 위해서다.
    const read = await iCloud.readFile(BACKUP_FILE_NAME);
    let remote: BackupContent | null = null;
    if (read.found) {
      remote = parseBackup(read.contents).data;
    }

    let merged: BackupContent;
    let localChanged = false;
    if (remote) {
      const result = await mergeBackupIntoLocal(remote);
      merged = result.merged;
      localChanged = result.changed;
    } else {
      merged = await getBackupContent();
    }

    const hasNothing =
      merged.entries.length === 0 &&
      Object.keys(merged.deletedDates).length === 0;
    if (!remote && hasNothing) {
      return { status: await saveStatus('ok', previous), localChanged, entryCount: 0 };
    }

    if (!remote || !isSameContent(remote, merged)) {
      await iCloud.writeFile(
        BACKUP_FILE_NAME,
        JSON.stringify(toBackupData(merged)),
      );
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
    return {
      status: await saveStatus(state, previous),
      localChanged,
      entryCount: merged.entries.length,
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
      };
    }
    return result;
  };
  running = run().finally(() => {
    running = null;
  });
  return running;
}
