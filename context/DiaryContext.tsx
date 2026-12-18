import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import {
  clearAllDiaries,
  deleteDiary,
  DiaryEntry,
  loadDiaryState,
  saveDiary,
  SaveDiaryInput,
  seedSampleDiaries,
  WidgetSnapshot,
} from '@/services/storage';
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
  seedSamples: (count?: number) => Promise<void>;
  resetAll: () => Promise<void>;
  showToast: (message: string) => void;
}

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

  const refresh = useCallback(async () => {
    try {
      const loaded = await loadDiaryState();
      setEntries(loaded.entries);
      setSnapshot(loaded.snapshot);
      setLoadFailed(false);
    } catch (error) {
      console.warn('[diary] Failed to load diaries:', error);
      setLoadFailed(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (fruitTimerRef.current) clearTimeout(fruitTimerRef.current);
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
      if (result.isNew) {
        highlightFruit(result.entry.id);
        showToast('새 열매가 맺혔어요!');
      } else {
        showToast('신앙일기가 수정되었어요.');
      }
      return { entry: result.entry, isNew: result.isNew };
    },
    [highlightFruit, showToast],
  );

  const removeEntry = useCallback(
    async (id: string) => {
      try {
        const result = await deleteDiary(id);
        setEntries(result.entries);
        setSnapshot(result.snapshot);
        showToast('일기가 삭제되었어요.');
        return true;
      } catch (error) {
        console.warn('[diary] Failed to delete diary:', error);
        showToast('삭제하지 못했어요. 다시 시도해 주세요.');
        return false;
      }
    },
    [showToast],
  );

  const seedSamples = useCallback(
    async (count: number = 5) => {
      try {
        const result = await seedSampleDiaries(count);
        setEntries(result.entries);
        setSnapshot(result.snapshot);
        if (result.entries[0]) {
          highlightFruit(result.entries[0].id);
        }
        showToast(`샘플 일기 ${count}개가 추가되었어요!`);
      } catch (error) {
        console.warn('[diary] Failed to seed samples:', error);
        showToast('샘플 일기를 추가하지 못했어요.');
      }
    },
    [highlightFruit, showToast],
  );

  const resetAll = useCallback(async () => {
    try {
      const result = await clearAllDiaries();
      setEntries(result.entries);
      setSnapshot(result.snapshot);
      setLoadFailed(false);
      setRecentFruitId(null);
      showToast('모든 기록이 초기화되었어요.');
    } catch (error) {
      console.warn('[diary] Failed to reset diaries:', error);
      showToast('초기화하지 못했어요. 다시 시도해 주세요.');
    }
  }, [showToast]);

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
        seedSamples,
        resetAll,
        showToast,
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
