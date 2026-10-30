import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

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
      <Text className="font-medium">{title}</Text>
      <Text className="text-muted-foreground text-sm">{description}</Text>
      <Button onPress={onAction}>
        <Text>{actionLabel}</Text>
      </Button>
    </View>
  );
}
