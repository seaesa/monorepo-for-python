import Delete02Icon from '@hugeicons/core-free-icons/Delete02Icon';
import { Alert, View } from 'react-native';

import type { TodoRead } from '@repo/api-client';
import { formatRelative } from '@repo/core';
import { useDeleteTodo, useToggleTodo } from '@repo/core/todos';
import { useTranslation } from '@repo/i18n';

import { Icon } from '@/components/design-system/icon';
import { Text } from '@/components/design-system/text';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';

export function TodoItem({ todo }: { todo: TodoRead }) {
  const { t } = useTranslation();
  const { toggle } = useToggleTodo();
  const deleteTodo = useDeleteTodo();

  const confirmDelete = () =>
    Alert.alert(t('todos.deleteTitle'), t('todos.deleteDescription'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('todos.delete'),
        style: 'destructive',
        onPress: () => deleteTodo.mutate({ path: { todoId: todo.id } }),
      },
    ]);

  return (
    <View className="flex-row items-center gap-3 px-4 py-3">
      <Checkbox
        checked={todo.completed}
        onCheckedChange={(checked) => toggle(todo.id, checked)}
        aria-label={t(todo.completed ? 'todos.markNotDone' : 'todos.markDone', {
          title: todo.title,
        })}
      />
      <View className="flex-1">
        <Text numberOfLines={1} tone={todo.completed ? 'muted' : 'default'} struck={todo.completed}>
          {todo.title}
        </Text>
        <Text variant="meta" tone="muted">
          {formatRelative(todo.createdAt)}
        </Text>
      </View>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t('todos.delete')}
        disabled={deleteTodo.isPending}
        onPress={confirmDelete}
      >
        <Icon icon={Delete02Icon} tone="muted" className="size-4.5" />
      </Button>
    </View>
  );
}
