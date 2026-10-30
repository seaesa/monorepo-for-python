'use client';

import type { TodoRead } from '@repo/api-client';
import { formatRelative } from '@repo/core';
import { TODO_STATUS_FILTERS, useTodoList } from '@repo/core/todos';
import { useTranslation } from '@repo/i18n';

import { DataTable } from '@/components/design-system/data-table/data-table';
import { FilterTabs, ListStates } from '@/components/design-system/list-states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDataTable } from '@/hooks/use-data-table';
import type { DataColumn } from '@/lib/data-table';

import { useTodoListUrl } from '../hooks/use-todo-list-url';
import { TodoDelete, TodoDone, TodoTitle } from './todo-actions';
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
      <span className="text-muted-foreground">{formatRelative(row.original.createdAt)}</span>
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
            <p className="font-medium text-foreground">
              {t(isSearching ? 'todos.noMatch.title' : 'todos.empty.title')}
            </p>
            <p>{t(isSearching ? 'todos.noMatch.description' : 'todos.empty.description')}</p>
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
