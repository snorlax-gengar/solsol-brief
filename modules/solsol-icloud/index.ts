import { requireOptionalNativeModule } from 'expo';

export type ICloudAccountStatus = 'available' | 'noAccount' | 'unavailable';

export type ICloudReadResult =
  | { found: true; contents: string }
  | { found: false };

export interface ICloudUploadStatus {
  uploaded: boolean;
  error?: 'quota' | 'other' | 'unavailable';
}

interface SolsolICloudModule {
  getAccountStatus(): Promise<ICloudAccountStatus>;
  readFile(name: string): Promise<ICloudReadResult>;
  writeFile(name: string, contents: string): Promise<void>;
  getUploadStatus(name: string): Promise<ICloudUploadStatus>;
}

/** iOS 개발·출시 빌드에서만 있다. Expo Go, Android, 웹에서는 null이다. */
export const SolsolICloud =
  requireOptionalNativeModule<SolsolICloudModule>('SolsolICloud');
