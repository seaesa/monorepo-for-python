'use client';

import { formatRelative } from '@repo/core';
import { DEFAULT_TASK_LIST, useTaskList } from '@repo/core/tasks';
import { useTranslation } from '@repo/i18n';

import { ListStates } from '@/components/design-system/list-states';
import { Text } from '@/components/design-system/text';
import { TextLink } from '@/components/design-system/text-link';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { routes } from '@/lib/routes';

import { TaskStatusBadge } from './task-status-badge';

const SHOWN = 5;

/** The newest tasks: the first rows of the task list, which it shares its cache with. */
export function RecentTasks() {
  const { t } = useTranslation();
  const { tasks, isPending, isLoadingError, refetch } = useTaskList(DEFAULT_TASK_LIST);
  const recent = tasks.slice(0, SHOWN);
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>{t('tasks.overview.recent')}</CardTitle>
        <CardAction>
          <TextLink href={routes.tasks()}>{t('tasks.overview.viewAll')}</TextLink>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ListStates
          isPending={isPending}
          isError={isLoadingError}
          isEmpty={recent.length === 0}
          onRetry={() => void refetch()}
          skeleton={<Skeleton className="h-32" />}
          errorTitle={t('tasks.loadError')}
          emptyTitle={t('tasks.empty.title')}
        >
          <ul className="flex flex-col gap-3">
            {recent.map((task) => (
              <li key={task.id} className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <Text size="sm" weight="medium" isTruncated>
                    {task.title}
                  </Text>
                  <Text size="xs" tone="muted">
                    {formatRelative(task.createdAt)}
                  </Text>
                </div>
                <TaskStatusBadge status={task.status} />
              </li>
            ))}
          </ul>
        </ListStates>
      </CardContent>
    </Card>
  );
}
