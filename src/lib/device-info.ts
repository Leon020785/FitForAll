import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { getLanguage } from '@/i18n';
import type { DeviceInfo } from './feedback';

/** Det, der står nederst i en fejlrapport: appversion, system og sprog – intet personligt. */
export function deviceInfo(): DeviceInfo {
  return {
    appVersion: Constants.expoConfig?.version ?? '?',
    platform: Platform.OS,
    osVersion: String(Platform.Version),
    language: getLanguage(),
  };
}
