import { View } from 'react-native';

import { Text } from '@/components/design-system/text';
import { Button } from '@/components/ui/button';

interface FormNoticeProps {
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
}

/** What a form shows instead of itself once it is done: text plus one action. */
export function FormNotice({ title, description, actionLabel, onAction }: FormNoticeProps) {
  return (
    <View className="gap-4">
      <Text variant="strong">{title}</Text>
      <Text variant="muted">{description}</Text>
      <Button onPress={onAction}>
        <Text>{actionLabel}</Text>
      </Button>
    </View>
  );
}
