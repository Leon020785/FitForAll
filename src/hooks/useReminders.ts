import * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { syncReminders } from '@/lib/reminders/scheduler';

/**
 * Holder påmindelserne opdaterede: ved start og hver gang appen kommer frem
 * (så fx vand-teksten passer til dagen). Tryk på en påmindelse åbner det rigtige sted.
 */
export function useReminders(): void {
  useEffect(() => {
    syncReminders();
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncReminders();
    });
    const tap = Notifications.addNotificationResponseReceivedListener((response) => {
      const url = response.notification.request.content.data?.url;
      if (typeof url === 'string' && url.startsWith('/')) router.push(url as Href);
    });
    return () => {
      app.remove();
      tap.remove();
    };
  }, []);
}
