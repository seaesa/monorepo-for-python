import * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useAuthStore } from '@repo/core/auth';
import { useRegisterPushDevice } from '@repo/core/notifications';
import { useLocale } from '@repo/core/preferences';

import { getExpoPushToken } from '@/lib/notifications';

/** Mount once inside the signed-in tree: registers this device and routes notification taps. */
export function usePushRegistration() {
  const isAuthenticated = useAuthStore((s) => !!s.accessToken);
  const locale = useLocale();
  const { mutateAsync: register } = useRegisterPushDevice();

  // Re-run on locale change: the server renders pushes in the language of the last registration.
  useEffect(() => {
    if (!isAuthenticated) return;
    void (async () => {
      const token = await getExpoPushToken();
      if (token)
        await register({ token, locale, platform: Platform.OS === 'ios' ? 'ios' : 'android' });
    })().catch(() => null);
  }, [isAuthenticated, locale, register]);

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const url = response.notification.request.content.data?.url;
      // The path is built by the server and typed routes cannot be checked at runtime; an unknown
      // path lands on the not-found screen.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see above
      if (typeof url === 'string') router.push(url as Href);
    });
    return () => subscription.remove();
  }, []);
}
