import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CloudState,
  CloudStatus,
  isCloudSupported,
  loadCloudStatus,
  syncWithCloud,
} from '@/services/cloudSync';
import { FRUIT_WORDS } from '@/components/FruitShape';
import { getSeason } from '@/utils/season';
import { refreshReminderSchedule } from '@/services/reminder';
import {
  clearAllDiaries,
  deleteDiary,
  DiaryEntry,
  loadDiaryState,
  saveDiary,
  SaveDiaryInput,
  saveHighlight,
  seedSampleDiaries,
  WidgetSnapshot,
} from '@/services/storage';
import type { ChapterRef } from '@/services/bible';
import type { HighlightColor, HighlightMap } from '@/services/bibleHighlights';
import { getKSTDateString, getMsUntilNextKSTMidnight } from '@/utils/date';

interface DiaryContextValue {
  entries: DiaryEntry[];
  snapshot: WidgetSnapshot;
  isLoading: boolean;
  /** 저장된 일기를 읽지 못한 상태. 이때 새로 저장하면 안 된다. */
  loadFailed: boolean;
  toastMessage: string | null;
  recentFruitId: string | null;
  refresh: () => Promise<void>;
  saveEntry: (input: SaveDiaryInput) => Promise<{
    entry: DiaryEntry;
    isNew: boolean;
  }>;
  /** 삭제에 성공하면 true */
  removeEntry: (id: string) => Promise<boolean>;
  /** 성경 형광펜을 칠하거나 지운다. 실패하면 null */
  markVerses: (
    ref: ChapterRef,
    verses: number[],
    color: HighlightColor | null,
  ) => Promise<HighlightMap | null>;
  seedSamples: (count?: number) => Promise<void>;
  resetAll: () => Promise<void>;
  showToast: (message: string) => void;
  /** iCloud 백업 상태 */
  cloudStatus: CloudStatus;
  /** 지금 iCloud와 동기화한다 */
  syncNow: () => Promise<void>;
}

/** 일기를 쓴 날은 알림이 오지 않도록 예약을 다시 맞춘다. */
function updateReminders() {
  refreshReminderSchedule().catch((error) =>
    console.warn('[reminder] Failed to update schedule:', error),
  );
}

const CLOUD_NOTICE_KEY = '@solsol_cloud_notice';
const CLOUD_SYNC_DELAY_MS = 1500;
/** iCloud와 연결하지 못했을 때 다시 시도하는 간격. 그 뒤로는 앱으로 돌아올 때 다시 한다. */
const CLOUD_ERROR_RETRY_MS = [10_000, 30_000, 90_000];

// 백업이 안 되고 있을 때 한 번만 알리는 문구
const CLOUD_NOTICES: Partial<Record<CloudState, string>> = {
  noAccount: 'iCloud에 로그인되어 있지 않아 일기가 백업되지 않아요.',
  unavailable: '솔솔믿음의 iCloud Drive가 꺼져 있어 일기가 백업되지 않아요.',
  quota: 'iCloud 저장 공간이 가득 차서 일기가 백업되지 않아요.',
};

const DEFAULT_SNAPSHOT: WidgetSnapshot = {
  startDate: getKSTDateString(),
  daysSinceStart: 1,
  totalFruits: 0,
  treeStage: 1,
  hasWrittenToday: false,
  lastUpdated: new Date().toISOString(),
};

const DiaryContext = createContext<DiaryContextValue | null>(null);

export function DiaryProvider({ children }: { children: React.ReactNode }) {
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [snapshot, setSnapshot] = useState<WidgetSnapshot>(DEFAULT_SNAPSHOT);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [recentFruitId, setRecentFruitId] = useState<string | null>(null);
  const [cloudStatus, setCloudStatus] = useState<CloudStatus>({
    state: isCloudSupported ? 'checking' : 'unsupported',
    lastBackedUpAt: null,
  });
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const errorRetriesRef = useRef(0);
  const runCloudSyncRef = useRef<() => Promise<void>>(async () => {});

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fruitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToastMessage(message);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  const highlightFruit = useCallback((entryId: string) => {
    if (fruitTimerRef.current) {
      clearTimeout(fruitTimerRef.current);
    }
    setRecentFruitId(entryId);
    fruitTimerRef.current = setTimeout(() => {
      setRecentFruitId(null);
    }, 3200);
  }, []);

  const loadLocal = useCallback(async () => {
    try {
      const loaded = await loadDiaryState();
      setEntries(loaded.entries);
      setSnapshot(loaded.snapshot);
      setLoadFailed(false);
      updateReminders();
    } catch (error) {
      console.warn('[diary] Failed to load diaries:', error);
      setLoadFailed(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const runCloudSync = useCallback(async () => {
    if (!isCloudSupported) return;
    const result = await syncWithCloud();
    setCloudStatus(result.status);
    if (result.localChanged) {
      await loadLocal();
    }

    // 확인 중이거나 연결에 실패했으면 잠시 뒤 다시 한다.
    let retryDelay = result.retryInMs;
    if (result.status.state === 'error') {
      retryDelay ??= CLOUD_ERROR_RETRY_MS[errorRetriesRef.current];
      errorRetriesRef.current += 1;
    } else {
      errorRetriesRef.current = 0;
    }
    if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    if (retryDelay !== undefined) {
      retryTimerRef.current = setTimeout(() => {
        void runCloudSyncRef.current();
      }, retryDelay);
    }

    if (result.restored && result.restored > 0) {
      showToast(`iCloud에서 일기 ${result.restored}개를 가져왔어요.`);
      return;
    }

    // 백업이 안 되는 상태가 처음 생기면 한 번만 알린다. 일기가 없으면 알리지 않는다.
    const notice = CLOUD_NOTICES[result.status.state];
    const noticedState = await AsyncStorage.getItem(CLOUD_NOTICE_KEY).catch(
      () => null,
    );
    if (notice && result.entryCount > 0 && noticedState !== result.status.state) {
      showToast(notice);
      await AsyncStorage.setItem(CLOUD_NOTICE_KEY, result.status.state).catch(
        () => undefined,
      );
    } else if (!notice && noticedState) {
      await AsyncStorage.removeItem(CLOUD_NOTICE_KEY).catch(() => undefined);
    }
  }, [loadLocal, showToast]);

  useEffect(() => {
    runCloudSyncRef.current = runCloudSync;
  }, [runCloudSync]);

  /** 일기를 바꾼 뒤 잠시 모아서 iCloud에 올린다. */
  const scheduleCloudSync = useCallback(() => {
    if (!isCloudSupported) return;
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      void runCloudSync();
    }, CLOUD_SYNC_DELAY_MS);
  }, [runCloudSync]);

  const refresh = useCallback(async () => {
    await loadLocal();
    await runCloudSync();
  }, [loadLocal, runCloudSync]);

  const syncNow = useCallback(async () => {
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    await runCloudSync();
  }, [runCloudSync]);

  useEffect(() => {
    loadCloudStatus().then(setCloudStatus).catch(() => undefined);
    refresh();
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (fruitTimerRef.current) clearTimeout(fruitTimerRef.current);
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, [refresh]);

  // 앱으로 돌아오거나 자정(KST)이 지나면 D+N과 오늘 작성 여부를 다시 계산한다.
  useEffect(() => {
    let midnightTimer: ReturnType<typeof setTimeout>;
    const armMidnightTimer = () => {
      clearTimeout(midnightTimer);
      midnightTimer = setTimeout(() => {
        void refresh();
        armMidnightTimer();
      }, getMsUntilNextKSTMidnight() + 500);
    };

    armMidnightTimer();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void refresh();
        armMidnightTimer();
      }
    });

    return () => {
      clearTimeout(midnightTimer);
      subscription.remove();
    };
  }, [refresh]);

  const saveEntry = useCallback(
    async (input: SaveDiaryInput) => {
      const result = await saveDiary(input);
      setEntries(result.entries);
      setSnapshot(result.snapshot);
      scheduleCloudSync();
      updateReminders();
      if (result.isNew) {
        highlightFruit(result.entry.id);
        showToast(`나무에 ${FRUIT_WORDS[getSeason()].object} 하나 더했어요!`);
      } else {
        showToast('신앙일기가 수정되었어요.');
      }
      return { entry: result.entry, isNew: result.isNew };
    },
    [highlightFruit, scheduleCloudSync, showToast],
  );

  const removeEntry = useCallback(
    async (id: string) => {
      try {
        const result = await deleteDiary(id);
        setEntries(result.entries);
        setSnapshot(result.snapshot);
        scheduleCloudSync();
        updateReminders();
        showToast('일기가 삭제되었어요.');
        return true;
      } catch (error) {
        console.warn('[diary] Failed to delete diary:', error);
        showToast('삭제하지 못했어요. 다시 시도해 주세요.');
        return false;
      }
    },
    [scheduleCloudSync, showToast],
  );

  const markVerses = useCallback(
    async (ref: ChapterRef, verses: number[], color: HighlightColor | null) => {
      try {
        const map = await saveHighlight(ref, verses, color);
        scheduleCloudSync();
        return map;
      } catch (error) {
        console.warn('[bible] Failed to save highlights:', error);
        showToast('형광펜을 저장하지 못했어요. 다시 시도해 주세요.');
        return null;
      }
    },
    [scheduleCloudSync, showToast],
  );

  const seedSamples = useCallback(
    async (count: number = 5) => {
      try {
        const result = await seedSampleDiaries(count);
        setEntries(result.entries);
        setSnapshot(result.snapshot);
        scheduleCloudSync();
        updateReminders();
        if (result.entries[0]) {
          highlightFruit(result.entries[0].id);
        }
        showToast(`샘플 일기 ${count}개가 추가되었어요!`);
      } catch (error) {
        console.warn('[diary] Failed to seed samples:', error);
        showToast('샘플 일기를 추가하지 못했어요.');
      }
    },
    [highlightFruit, scheduleCloudSync, showToast],
  );

  const resetAll = useCallback(async () => {
    try {
      const result = await clearAllDiaries();
      setEntries(result.entries);
      setSnapshot(result.snapshot);
      scheduleCloudSync();
      updateReminders();
      setLoadFailed(false);
      setRecentFruitId(null);
      showToast('모든 기록이 초기화되었어요.');
    } catch (error) {
      console.warn('[diary] Failed to reset diaries:', error);
      showToast('초기화하지 못했어요. 다시 시도해 주세요.');
    }
  }, [scheduleCloudSync, showToast]);

  return (
    <DiaryContext.Provider
      value={{
        entries,
        snapshot,
        isLoading,
        loadFailed,
        toastMessage,
        recentFruitId,
        refresh,
        saveEntry,
        removeEntry,
        markVerses,
        seedSamples,
        resetAll,
        showToast,
        cloudStatus,
        syncNow,
      }}
    >
      {children}
    </DiaryContext.Provider>
  );
}

export function useDiary() {
  const ctx = useContext(DiaryContext);
  if (!ctx) {
    throw new Error('useDiary must be used inside DiaryProvider');
  }
  return ctx;
}
