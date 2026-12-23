'use client';
import { Delete02Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useState } from 'react';

import type { TaskRead } from '@repo/api-client';
import { formatRelative } from '@repo/core';
import {
  TASK_STATUS_FILTERS,
  useDeleteTask,
  useTaskList,
  useSetTaskStatus,
} from '@repo/core/tasks';
import { useTranslation } from '@repo/i18n';

import { DataTable } from '@/components/design-system/data-table/data-table';
import { FilterTabs, ListStates } from '@/components/design-system/list-states';
import { Text } from '@/components/design-system/text';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDataTable } from '@/hooks/use-data-table';
import type { DataColumn } from '@/lib/data-table';

import { useTaskListUrl } from '../hooks/use-task-list-url';

import { TaskListSkeleton } from './task-list-skeleton';
import { TaskStatusSelect } from './task-status-select';

const COLUMNS: DataColumn<TaskRead>[] = [
  {
    id: 'title',
    label: 'tasks.columns.title',
    enableHiding: false,
    cell: ({ row }) => <TaskTitle task={row.original} />,
  },
  {
    id: 'status',
    label: 'tasks.columns.status',
    cell: ({ row }) => <TaskStatusCell task={row.original} />,
  },
  {
    id: 'dueAt',
    label: 'tasks.columns.due',
    cell: ({ row }) => (
      <Text size="sm" as="span" tone="muted">
        {formatRelative(row.original.dueAt)}
      </Text>
    ),
  },
  {
    id: 'createdAt',
    label: 'tasks.columns.created',
    cell: ({ row }) => (
      <Text size="sm" as="span" tone="muted">
        {formatRelative(row.original.createdAt)}
      </Text>
    ),
  },
  {
    id: 'actions',
    label: 'table.actions',
    enableHiding: false,
    cell: ({ row }) => <TaskDelete task={row.original} />,
  },
];

export function TaskList() {
  const { t } = useTranslation();
  const { list, update } = useTaskListUrl();
  const { tasks, hasNextPage, isFetchingNextPage, ...query } = useTaskList(list);
  // Rows come a page at a time, so headers do not sort: the server's order stands.
  const table = useDataTable({
    id: 'tasks',
    columns: COLUMNS,
    data: tasks,
    getRowId: (task) => task.id,
  });
  const isSearching = list.search.trim() !== '';

  return (
    <ListStates
      isPending={query.isPending}
      isError={query.isLoadingError}
      isEmpty={false}
      onRetry={() => void query.refetch()}
      skeleton={<TaskListSkeleton />}
      errorTitle={t('tasks.loadError')}
      emptyTitle={t('tasks.empty.title')}
    >
      <DataTable
        table={table}
        toolbar={
          <>
            <FilterTabs
              options={TASK_STATUS_FILTERS}
              value={list.status}
              onChange={(status) => update({ status })}
              label={(key) => t(key === 'all' ? 'tasks.filters.all' : `tasks.statuses.${key}`)}
            />
            <Input
              type="search"
              className="h-8 sm:max-w-60"
              value={list.search}
              onChange={(event) => update({ search: event.target.value })}
              placeholder={t('tasks.search')}
              aria-label={t('tasks.search')}
            />
          </>
        }
        empty={
          <div className="flex flex-col gap-1">
            <Text size="sm" weight="medium">
              {t(isSearching ? 'tasks.noMatch.title' : 'tasks.empty.title')}
            </Text>
            <Text size="sm" tone="muted">
              {t(isSearching ? 'tasks.noMatch.description' : 'tasks.empty.description')}
            </Text>
          </div>
        }
        footer={
          hasNextPage ? (
            <>
              {query.isFetchNextPageError ? (
                <Text size="sm" tone="muted">
                  {t('tasks.loadError')}
                </Text>
              ) : null}
              <Button
                variant="outline"
                disabled={isFetchingNextPage}
                onClick={() => void query.fetchNextPage()}
              >
                {isFetchingNextPage ? t('common.loading') : t('tasks.loadMore')}
              </Button>
            </>
          ) : null
        }
      />
    </ListStates>
  );
}

/** Changes a task's status in place. */
function TaskStatusCell({ task }: { task: TaskRead }) {
  const { setStatus } = useSetTaskStatus();
  return <TaskStatusSelect value={task.status} onChange={(status) => setStatus(task.id, status)} />;
}

/** Title and description of a task row; done tasks are struck through. */
function TaskTitle({ task }: { task: TaskRead }) {
  const isDone = task.status === 'DONE';
  return (
    <div className="max-w-md min-w-0">
      <Text size="sm" tone={isDone ? 'muted' : 'default'} isStruck={isDone} isTruncated>
        {task.title}
      </Text>
      {task.description ? (
        <Text size="xs" tone="muted" isTruncated>
          {task.description}
        </Text>
      ) : null}
    </div>
  );
}

/** Deletes a task after confirmation. */
function TaskDelete({ task }: { task: TaskRead }) {
  const { t } = useTranslation();
  const deleteTask = useDeleteTask();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  return (
    <AlertDialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
      <AlertDialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t('tasks.delete')}
            disabled={deleteTask.isPending}
          />
        }
      >
        <HugeiconsIcon icon={Delete02Icon} />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('tasks.deleteTitle')}</AlertDialogTitle>
          <AlertDialogDescription>{t('tasks.deleteDescription')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => {
              setIsConfirmOpen(false);
              deleteTask.mutate({ path: { taskId: task.id } });
            }}
          >
            {t('tasks.delete')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
