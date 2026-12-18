import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import {
  isReminderSupported,
  restoreReminderSchedule,
} from '@/services/reminder';

/** 리마인더 알림을 누르면 오늘의 일기 작성 화면을 연다. */
export function useReminderNavigation() {
  const router = useRouter();

  useEffect(() => {
    if (!isReminderSupported) return;

    const handleResponse = (response: Notifications.NotificationResponse) => {
      // 처리한 응답을 지워 다음 실행 때 다시 열리지 않게 한다.
      Notifications.clearLastNotificationResponse();
      if (response.notification.request.content.data?.screen === 'editor') {
        router.navigate('/editor');
      }
    };

    const initial = Notifications.getLastNotificationResponse();
    if (initial) handleResponse(initial);

    const subscription =
      Notifications.addNotificationResponseReceivedListener(handleResponse);
    restoreReminderSchedule().catch((error) =>
      console.warn('[reminder] Failed to restore schedule:', error),
    );
    return () => subscription.remove();
  }, [router]);
}
