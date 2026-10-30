import { SafeAreaView } from 'react-native-safe-area-context';

import { useTranslation } from '@repo/i18n';

import { Text } from '@/components/design-system/text';
import { UnverifiedBanner } from '@/features/auth/components/unverified-banner';
import { TodoList } from '@/features/todos/components/todo-list';

export default function TodosScreen() {
  const { t } = useTranslation();
  return (
    <SafeAreaView edges={['top']} className="bg-background flex-1">
      <Text variant="h3" className="mx-4 mt-4">
        {t('todos.title')}
      </Text>
      <UnverifiedBanner />
      <TodoList />
    </SafeAreaView>
  );
}
