import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { parseBackup, toBackupData } from '@/services/backupData';
import { addEntriesFromFile, getBackupContent } from '@/services/storage';
import { getKSTDateString } from '@/utils/date';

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

  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    UTI: 'public.json',
    dialogTitle: '일기 내보내기',
  });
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

  const text = await new File(result.assets[0].uri).text();
  const { data, skipped } = parseBackup(text);
  return {
    total: data.entries.length,
    skipped,
    apply: async () => {
      // 파일의 삭제 기록과 같은 날짜 일기는 쓰지 않는다 (addMissingEntries 참고).
      return addEntriesFromFile(data.entries);
    },
  };
}
