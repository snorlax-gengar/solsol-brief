import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native';
import { isRunningInExpoGo } from 'expo';
import {
  AlertCircle,
  CheckCircle2,
  CloudUpload,
  Download,
  Upload,
} from 'lucide-react-native';
import {
  Radius,
  Spacing,
  useColors,
  makeStyles,
} from '@/constants/theme';
import { useDiary } from '@/context/DiaryContext';
import { useLock } from '@/context/LockContext';
import { exportBackupFile, pickBackupFile } from '@/services/backupFile';
import { CloudStatus } from '@/services/cloudSync';

function formatBackupTime(iso: string): string {
  const date = new Date(iso);
  const isToday = date.toDateString() === new Date().toDateString();
  const hour = date.getHours();
  const time = `${hour < 12 ? '오전' : '오후'} ${hour % 12 || 12}:${String(
    date.getMinutes(),
  ).padStart(2, '0')}`;
  return isToday
    ? `오늘 ${time}`
    : `${date.getMonth() + 1}월 ${date.getDate()}일 ${time}`;
}

interface StatusView {
  tone: 'good' | 'busy' | 'warn';
  title: string;
  detail: string;
  /** 설정 앱으로 안내할 때 */
  openSettings?: boolean;
}

function describe(status: CloudStatus): StatusView {
  const last = status.lastBackedUpAt
    ? `마지막 백업: ${formatBackupTime(status.lastBackedUpAt)}`
    : '';
  switch (status.state) {
    case 'checking':
      return {
        tone: 'busy',
        title: 'iCloud에서 예전 백업을 찾는 중이에요',
        detail: '앱을 다시 설치했다면 1분 안에 일기가 돌아와요.',
      };
    case 'ok':
      return { tone: 'good', title: 'iCloud에 안전하게 보관 중이에요', detail: last };
    case 'uploading':
      return {
        tone: 'busy',
        title: 'iCloud에 올리는 중이에요',
        detail: last || '인터넷에 연결되면 자동으로 올라가요.',
      };
    case 'noAccount':
      return {
        tone: 'warn',
        title: 'iCloud에 로그인되어 있지 않아요',
        detail:
          '설정 앱에서 Apple 계정에 로그인하면 자동으로 백업돼요. 그 전까지는 아래에서 파일로 내보내 주세요.',
        openSettings: true,
      };
    case 'unavailable':
      return {
        tone: 'warn',
        title: '솔솔믿음의 iCloud Drive가 꺼져 있어요',
        detail:
          '설정 앱 → Apple 계정 → iCloud → iCloud Drive에서 솔솔믿음을 켜 주세요. 그 전까지는 아래에서 파일로 내보내 주세요.',
        openSettings: true,
      };
    case 'quota':
      return {
        tone: 'warn',
        title: 'iCloud 저장 공간이 가득 찼어요',
        detail:
          '일기는 휴대폰에 그대로 있지만 백업되지 않고 있어요. iCloud 공간을 정리하거나 아래에서 파일로 내보내 주세요.',
        openSettings: true,
      };
    case 'error':
      return {
        tone: 'busy',
        title: 'iCloud와 잠시 연결하지 못했어요',
        detail: last || '앱을 다시 열면 다시 시도해요.',
      };
    case 'unsupported':
    default:
      if (Platform.OS === 'android') {
        return {
          tone: 'good',
          title: 'Google 계정에 자동 백업돼요',
          detail:
            '휴대폰의 Google 백업이 켜져 있으면 앱을 다시 설치해도 일기가 돌아와요.',
        };
      }
      return {
        tone: 'busy',
        title: 'iCloud 백업은 정식 앱에서 동작해요',
        detail: isRunningInExpoGo()
          ? 'Expo Go에서는 iCloud를 쓸 수 없어요.'
          : '이 기기에서는 iCloud 백업을 쓸 수 없어요.',
      };
  }
}

export function BackupCard() {
  const Colors = useColors();
  const styles = useStyles();
  const { cloudStatus, syncNow, refresh, showToast, entries } = useDiary();
  const { runWithSystemPrompt } = useLock();
  const [busy, setBusy] = useState<'sync' | 'export' | 'import' | null>(null);
  const view = describe(cloudStatus);
  const canSync = cloudStatus.state !== 'unsupported';

  const handleSync = async () => {
    setBusy('sync');
    try {
      await syncNow();
    } finally {
      setBusy(null);
    }
  };

  const handleExport = async () => {
    if (entries.length === 0) {
      showToast('내보낼 일기가 아직 없어요.');
      return;
    }
    const confirmed = await new Promise<boolean>((resolve) => {
      Alert.alert(
        '파일로 내보내기',
        '이 파일에는 일기 내용이 암호화 없이 그대로 들어 있어요. 믿을 수 있는 곳에만 보관하고, 다른 사람에게 보내지 않도록 주의해 주세요.',
        [
          { text: '취소', style: 'cancel', onPress: () => resolve(false) },
          { text: '내보내기', onPress: () => resolve(true) },
        ],
        { cancelable: true, onDismiss: () => resolve(false) },
      );
    });
    if (!confirmed) return;
    setBusy('export');
    try {
      await runWithSystemPrompt(exportBackupFile);
    } catch (error) {
      console.warn('[backup] Export failed:', error);
      showToast('내보내지 못했어요. 다시 시도해 주세요.');
    } finally {
      setBusy(null);
    }
  };

  const handleImport = async () => {
    setBusy('import');
    try {
      const picked = await runWithSystemPrompt(pickBackupFile);
      if (!picked) return;
      if (picked.total === 0) {
        showToast('파일에 가져올 일기가 없어요.');
        return;
      }
      const confirmed = await new Promise<boolean>((resolve) => {
        Alert.alert(
          '일기 가져오기',
          `일기 ${picked.total}개를 가져올까요?\n이미 일기가 있는 날짜는 그대로 두고, 없는 날짜만 추가해요.`,
          [
            { text: '취소', style: 'cancel', onPress: () => resolve(false) },
            { text: '가져오기', onPress: () => resolve(true) },
          ],
          { cancelable: true, onDismiss: () => resolve(false) },
        );
      });
      if (!confirmed) return;

      const { added } = await picked.apply();
      await refresh();
      showToast(
        added > 0
          ? `새 일기 ${added}개를 가져왔어요.`
          : '이미 있는 일기라 새로 추가된 건 없어요.',
      );
    } catch (error) {
      console.warn('[backup] Import failed:', error);
      showToast(
        error instanceof SyntaxError
          ? '파일을 읽지 못했어요. 솔솔믿음에서 내보낸 파일인지 확인해 주세요.'
          : error instanceof Error && error.message
            ? error.message
            : '가져오지 못했어요. 다시 시도해 주세요.',
      );
    } finally {
      setBusy(null);
    }
  };

  const StatusIcon =
    view.tone === 'good'
      ? CheckCircle2
      : view.tone === 'warn'
        ? AlertCircle
        : CloudUpload;
  const iconColor =
    view.tone === 'good'
      ? Colors.primary
      : view.tone === 'warn'
        ? Colors.danger
        : Colors.textSecondary;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>일기 백업</Text>

      <View style={[styles.status, view.tone === 'warn' && styles.statusWarn]}>
        <StatusIcon size={20} color={iconColor} />
        <View style={styles.statusText}>
          <Text style={styles.statusTitle}>{view.title}</Text>
          {view.detail ? (
            <Text style={styles.statusDetail}>{view.detail}</Text>
          ) : null}
          {view.openSettings && (
            <Pressable
              onPress={() => void Linking.openSettings()}
              accessibilityRole="link"
              hitSlop={6}
            >
              <Text style={styles.link}>설정 앱 열기</Text>
            </Pressable>
          )}
        </View>
      </View>

      {canSync && (
        <Text style={styles.syncHint}>
          이 기기의 일기를 iCloud에 올리고, iCloud에만 있는 일기는 가져와요.
        </Text>
      )}
      {canSync && (
        <Pressable
          onPress={() => void handleSync()}
          disabled={busy !== null}
          accessibilityRole="button"
          style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
        >
          {busy === 'sync' ? (
            <ActivityIndicator color={Colors.primaryDark} />
          ) : (
            <Text style={styles.primaryButtonText}>지금 동기화하기</Text>
          )}
        </Pressable>
      )}

      <View style={styles.fileArea}>
        <Text style={styles.fileHint}>
          다른 휴대폰으로 옮기거나 따로 보관하고 싶을 때 파일로 저장할 수 있어요.
        </Text>
        <View style={styles.fileRow}>
          <Pressable
            onPress={() => void handleExport()}
            disabled={busy !== null}
            accessibilityRole="button"
            style={({ pressed }) => [styles.fileButton, pressed && styles.pressed]}
          >
            {busy === 'export' ? (
              <ActivityIndicator color={Colors.primaryDark} />
            ) : (
              <>
                <Upload size={16} color={Colors.primaryDark} />
                <Text style={styles.fileButtonText}>파일로 내보내기</Text>
              </>
            )}
          </Pressable>
          <Pressable
            onPress={() => void handleImport()}
            disabled={busy !== null}
            accessibilityRole="button"
            style={({ pressed }) => [styles.fileButton, pressed && styles.pressed]}
          >
            {busy === 'import' ? (
              <ActivityIndicator color={Colors.primaryDark} />
            ) : (
              <>
                <Download size={16} color={Colors.primaryDark} />
                <Text style={styles.fileButtonText}>파일에서 가져오기</Text>
              </>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const useStyles = makeStyles((Colors, Typography) => ({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  title: {
    ...Typography.subtitle,
  },
  status: {
    flexDirection: 'row',
    gap: Spacing.sm + 2,
    padding: Spacing.md,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceSubtle,
  },
  statusWarn: {
    backgroundColor: Colors.dangerSoft,
  },
  statusText: {
    flex: 1,
    gap: 4,
  },
  statusTitle: {
    ...Typography.body,
    fontWeight: '500',
  },
  statusDetail: {
    ...Typography.bodySecondary,
  },
  link: {
    ...Typography.bodySecondary,
    color: Colors.primaryDark,
    fontWeight: '500',
    marginTop: 2,
  },
  syncHint: {
    ...Typography.caption,
    marginBottom: -Spacing.xs,
  },
  primaryButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
    backgroundColor: Colors.primarySoft,
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.primaryDark,
  },
  fileArea: {
    gap: Spacing.sm,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  fileHint: {
    ...Typography.caption,
  },
  fileRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  fileButton: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  fileButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.primaryDark,
  },
  pressed: {
    opacity: 0.75,
  },
}));
