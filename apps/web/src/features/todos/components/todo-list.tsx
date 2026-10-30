'use client';
import { Delete02Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useState } from 'react';

import type { TodoRead } from '@repo/api-client';
import { formatRelative } from '@repo/core';
import { TODO_STATUS_FILTERS, useDeleteTodo, useTodoList, useToggleTodo } from '@repo/core/todos';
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
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { useDataTable } from '@/hooks/use-data-table';
import type { DataColumn } from '@/lib/data-table';

import { useTodoListUrl } from '../hooks/use-todo-list-url';

import { TodoListSkeleton } from './todo-list-skeleton';

const COLUMNS: DataColumn<TodoRead>[] = [
  {
    id: 'done',
    label: 'todos.columns.done',
    enableHiding: false,
    cell: ({ row }) => <TodoDone todo={row.original} />,
  },
  {
    id: 'title',
    label: 'todos.columns.title',
    enableHiding: false,
    cell: ({ row }) => <TodoTitle todo={row.original} />,
  },
  {
    id: 'createdAt',
    label: 'todos.columns.created',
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
    cell: ({ row }) => <TodoDelete todo={row.original} />,
  },
];

export function TodoList() {
  const { t } = useTranslation();
  const { list, update } = useTodoListUrl();
  const { todos, isPending, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useTodoList(list);
  // Rows come a page at a time, so headers do not sort: the server's order stands.
  const table = useDataTable({
    id: 'todos',
    columns: COLUMNS,
    data: todos,
    getRowId: (todo) => todo.id,
  });
  const isSearching = list.search.trim() !== '';

  return (
    <ListStates
      isPending={isPending}
      isError={isError}
      isEmpty={false}
      onRetry={() => void refetch()}
      skeleton={<TodoListSkeleton />}
      errorTitle={t('todos.loadError')}
      emptyTitle={t('todos.empty.title')}
    >
      <DataTable
        table={table}
        toolbar={
          <>
            <FilterTabs
              options={TODO_STATUS_FILTERS}
              value={list.status}
              onChange={(status) => update({ status })}
              label={(key) => t(`todos.filters.${key}`)}
            />
            <Input
              type="search"
              className="h-8 sm:max-w-60"
              value={list.search}
              onChange={(event) => update({ search: event.target.value })}
              placeholder={t('todos.search')}
              aria-label={t('todos.search')}
            />
          </>
        }
        empty={
          <div className="flex flex-col gap-1">
            <Text size="sm" weight="medium">
              {t(isSearching ? 'todos.noMatch.title' : 'todos.empty.title')}
            </Text>
            <Text size="sm" tone="muted">
              {t(isSearching ? 'todos.noMatch.description' : 'todos.empty.description')}
            </Text>
          </div>
        }
        footer={
          hasNextPage ? (
            <Button
              variant="outline"
              disabled={isFetchingNextPage}
              onClick={() => void fetchNextPage()}
            >
              {isFetchingNextPage ? t('common.loading') : t('todos.loadMore')}
            </Button>
          ) : null
        }
      />
    </ListStates>
  );
}

/** The done checkbox of a todo row. */
function TodoDone({ todo }: { todo: TodoRead }) {
  const { t } = useTranslation();
  const { toggle } = useToggleTodo();
  return (
    <Checkbox
      checked={todo.completed}
      onCheckedChange={(checked) => toggle(todo.id, checked)}
      aria-label={t(todo.completed ? 'todos.markNotDone' : 'todos.markDone', {
        title: todo.title,
      })}
    />
  );
}

/** Title and description of a todo row; done todos are struck through. */
function TodoTitle({ todo }: { todo: TodoRead }) {
  return (
    <div className="max-w-md min-w-0">
      <Text
        size="sm"
        tone={todo.completed ? 'muted' : 'default'}
        isStruck={todo.completed}
        isTruncated
      >
        {todo.title}
      </Text>
      {todo.description ? (
        <Text size="xs" tone="muted" isTruncated>
          {todo.description}
        </Text>
      ) : null}
    </div>
  );
}

/** Deletes a todo after confirmation. */
function TodoDelete({ todo }: { todo: TodoRead }) {
  const { t } = useTranslation();
  const deleteTodo = useDeleteTodo();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  return (
    <AlertDialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
      <AlertDialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t('todos.delete')}
            disabled={deleteTodo.isPending}
          />
        }
      >
        <HugeiconsIcon icon={Delete02Icon} />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('todos.deleteTitle')}</AlertDialogTitle>
          <AlertDialogDescription>{t('todos.deleteDescription')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => {
              setIsConfirmOpen(false);
              deleteTodo.mutate({ path: { todoId: todo.id } });
            }}
          >
            {t('todos.delete')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
