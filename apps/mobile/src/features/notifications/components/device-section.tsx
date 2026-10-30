import { View } from 'react-native';

import { useSendTestPush } from '@repo/core/notifications';
import { useTranslation } from '@repo/i18n';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useCurrentLocation } from '@/hooks/use-current-location';

/** ~11 m precision: enough to recognise a place, not to track a person. */
const COORDINATE_DECIMALS = 4;

export function DeviceSection() {
  const { t } = useTranslation();
  const testPush = useSendTestPush();
  const location = useCurrentLocation();

  return (
    <View className="gap-3">
      <Text variant="large">{t('device.title')}</Text>
      <Button variant="outline" disabled={testPush.isPending} onPress={() => testPush.mutate({})}>
        <Text>{t('device.sendTestPush')}</Text>
      </Button>
      {testPush.isSuccess ? (
        <Text className="text-muted-foreground text-sm">{t('device.testPushQueued')}</Text>
      ) : null}
      <Button
        variant="outline"
        disabled={location.status === 'loading'}
        onPress={() => void location.request()}
      >
        <Text>{t('device.showLocation')}</Text>
      </Button>
      {location.status === 'ready' && location.coords ? (
        <Text className="text-muted-foreground text-sm">
          {t('device.coordinates', {
            latitude: location.coords.latitude.toFixed(COORDINATE_DECIMALS),
            longitude: location.coords.longitude.toFixed(COORDINATE_DECIMALS),
          })}
        </Text>
      ) : null}
      {location.status === 'denied' || location.status === 'error' ? (
        <Text className="text-destructive text-sm">{t(`device.location.${location.status}`)}</Text>
      ) : null}
    </View>
  );
}
