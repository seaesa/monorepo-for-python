import Delete02Icon from '@hugeicons/core-free-icons/Delete02Icon';
import { Alert, View } from 'react-native';

import type { TaskRead } from '@repo/api-client';
import { formatRelative } from '@repo/core';
import { useDeleteTask, useSetTaskStatus } from '@repo/core/tasks';
import { useTranslation } from '@repo/i18n';

import { Icon } from '@/components/design-system/icon';
import { Text } from '@/components/design-system/text';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';

export function TaskItem({ task }: { task: TaskRead }) {
  const { t } = useTranslation();
  const { setStatus } = useSetTaskStatus();
  const deleteTask = useDeleteTask();
  const isDone = task.status === 'DONE';

  const confirmDelete = () =>
    Alert.alert(t('tasks.deleteTitle'), t('tasks.deleteDescription'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('tasks.delete'),
        style: 'destructive',
        onPress: () => deleteTask.mutate({ path: { taskId: task.id } }),
      },
    ]);

  return (
    <View className="flex-row items-center gap-3 px-4 py-3">
      <Checkbox
        checked={isDone}
        onCheckedChange={(checked) => setStatus(task.id, checked ? 'DONE' : 'TODO')}
        aria-label={t(isDone ? 'tasks.markNotDone' : 'tasks.markDone', {
          title: task.title,
        })}
      />
      <View className="flex-1">
        <Text numberOfLines={1} tone={isDone ? 'muted' : 'default'} struck={isDone}>
          {task.title}
        </Text>
        <Text variant="meta" tone="muted">
          {formatRelative(task.createdAt)}
        </Text>
      </View>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t('tasks.delete')}
        disabled={deleteTask.isPending}
        onPress={confirmDelete}
      >
        <Icon icon={Delete02Icon} tone="muted" className="size-4.5" />
      </Button>
    </View>
  );
}
