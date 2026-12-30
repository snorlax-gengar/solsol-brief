import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { parseBackup, toBackupData } from '@/services/backupData';
import { addEntriesFromFile, getBackupContent } from '@/services/storage';
import { getKSTDateString } from '@/utils/date';

const EXPORT_NAME = /^solsol-diary-.*\.json$/;

/** 내보내기에 썼던 파일(암호화 안 된 일기)을 앱 임시 폴더에서 지운다 */
export function removeExportedFiles(): void {
  if (Platform.OS === 'web') return;
  try {
    for (const item of new Directory(Paths.cache).list()) {
      if (item instanceof File && EXPORT_NAME.test(item.name)) item.delete();
    }
  } catch (error) {
    console.warn('[backup] Failed to remove exported files:', error);
  }
}

/** 일기를 파일로 만들어 공유 시트를 연다. 저장 위치는 사용자가 고른다. */
export async function exportBackupFile(): Promise<number> {
  const content = await getBackupContent();
  const file = new File(
    Paths.cache,
    `solsol-diary-${getKSTDateString()}.json`,
  );
  if (file.exists) file.delete();
  file.create();
  file.write(JSON.stringify(toBackupData(content), null, 2));

  try {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      UTI: 'public.json',
      dialogTitle: '일기 내보내기',
    });
  } finally {
    // Android는 받는 앱이 창이 닫힌 뒤에 읽을 수 있어 다음 실행 때 지운다.
    if (Platform.OS === 'ios') removeExportedFiles();
  }
  return content.entries.length;
}

export interface PickedBackup {
  total: number;
  skipped: number;
  apply: () => Promise<{ added: number }>;
}

/** 파일을 고르게 하고 내용을 확인한다. 실제로 합치는 건 apply()를 불렀을 때다. */
export async function pickBackupFile(): Promise<PickedBackup | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled || !result.assets?.[0]) return null;

  const copy = new File(result.assets[0].uri);
  let text: string;
  try {
    text = await copy.text();
  } finally {
    // 고른 파일의 복사본도 일기가 그대로 들어 있으므로 바로 지운다.
    try {
      copy.delete();
    } catch {
      // 지우지 못해도 가져오기는 계속한다.
    }
  }
  const { data, skipped } = parseBackup(text);
  return {
    total: data.entries.length,
    skipped,
    apply: async () => {
      // 파일의 삭제 기록과 같은 날짜 일기는 쓰지 않는다 (addMissingEntries 참고).
      return addEntriesFromFile(data.entries, data.highlights);
    },
  };
}
