import { SafeAreaView } from 'react-native-safe-area-context';

import { useTranslation } from '@repo/i18n';

import { Text } from '@/components/design-system/text';
import { UnverifiedBanner } from '@/features/auth/components/unverified-banner';
import { TaskList } from '@/features/tasks/components/task-list';

export default function TasksScreen() {
  const { t } = useTranslation();
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <Text variant="h3" className="mx-4 mt-4">
        {t('tasks.title')}
      </Text>
      <UnverifiedBanner />
      <TaskList />
    </SafeAreaView>
  );
}
