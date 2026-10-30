'use client';
import { useTranslation } from '@repo/i18n';

import { Text } from '@/components/design-system/text';

import { TodoComposer } from './todo-composer';
import { TodoList } from './todo-list';

export function TodosView() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-6">
      <Text as="h1" size="xl" weight="semibold">
        {t('todos.title')}
      </Text>
      <TodoComposer />
      <TodoList />
    </div>
  );
}
