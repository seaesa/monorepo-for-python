import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryKey,
} from '@tanstack/react-query';
import { useDebounce } from 'ahooks';

import {
  listTasks,
  type CursorPageTaskRead,
  type ListTasksData,
  type TaskRead,
  type TaskStatus,
  type TaskUpdate,
} from '@repo/api-client';
import {
  createTaskMutation,
  deleteTaskMutation,
  getTaskQueryKey,
  getTaskStatsOptions,
  listTasksInfiniteQueryKey,
  updateTaskMutation,
} from '@repo/api-client/query';
import { zListTasksQuery, zTaskStatus } from '@repo/api-client/zod';

import { SEARCH_DEBOUNCE_MS } from '#/config';
import { utcOffsetMinutes } from '#/lib/date';
import { searchTerm } from '#/lib/search-term';

import { invalidateTasks, taskListKeyPrefix } from './keys';

export type TaskFilters = NonNullable<ListTasksData['query']>;

/** Cursor pagination: each page carries `nextCursor` for the following request. */
export function useInfiniteTasks(filters: TaskFilters = {}) {
  return useInfiniteQuery({
    queryKey: listTasksInfiniteQueryKey({ query: filters }),
    // The generated infinite options branch on `typeof pageParam === "object"`, which is also
    // true for `null` — the "first page" sentinel — so they throw before the first request.
    // This is the same generated call without that branch: no cursor means "newest first".
    queryFn: async ({ pageParam, signal }) => {
      const { data } = await listTasks({
        query: { ...filters, cursor: pageParam ?? undefined },
        signal,
        throwOnError: true,
      });
      return data;
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    placeholderData: keepPreviousData,
  });
}

/** The figures of the overview; days start at the user's own midnight. */
export function useTaskStats() {
  return useQuery(getTaskStatsOptions({ query: { utcOffset: utcOffsetMinutes() } }));
}

/** In the order a task goes through them; labels are `tasks.statuses.<status>`. */
export const TASK_STATUSES = zTaskStatus.options;

export type TaskStatusFilter = 'all' | TaskStatus;

/** Status tabs shown above the list. */
export const TASK_STATUS_FILTERS: { key: TaskStatusFilter }[] = [
  { key: 'all' },
  ...TASK_STATUSES.map((key) => ({ key })),
];

/** Everything that decides what the task list shows. Web keeps it in the URL, mobile in state. */
export interface TaskListState {
  status: TaskStatusFilter;
  search: string;
}

export const DEFAULT_TASK_LIST: TaskListState = { status: 'all', search: '' };

/** The list `state` asks for, as flattened pages (page size: the API default). Typing in the
 * search box waits for a pause before it queries, so each keystroke is not a request. */
export function useTaskList(state: TaskListState) {
  const search = useDebounce(state.search, { wait: SEARCH_DEBOUNCE_MS });
  const status = state.status === 'all' ? undefined : state.status;
  const query = useInfiniteTasks({ status, q: searchTerm(zListTasksQuery.shape.q, search) });
  const tasks = query.data?.pages.flatMap((page) => page.items) ?? [];
  return { ...query, tasks };
}

type TaskPages = InfiniteData<CursorPageTaskRead>;
type TaskCacheSnapshot = [QueryKey, TaskPages | undefined][];

type TaskPatch = Partial<Pick<TaskRead, 'title' | 'description' | 'status' | 'dueAt'>>;

/** Only the fields the client actually sent, with nulls for non-nullable ones dropped. */
function toPatch(body: TaskUpdate): TaskPatch {
  const patch: TaskPatch = {};
  if (body.title != null) patch.title = body.title;
  if (body.description !== undefined) patch.description = body.description;
  if (body.status != null) patch.status = body.status;
  if (body.dueAt !== undefined) patch.dueAt = body.dueAt;
  return patch;
}

function mapItems(pages: TaskPages, update: (task: TaskRead) => TaskRead): TaskPages {
  return {
    ...pages,
    pages: pages.pages.map((page) => ({ ...page, items: page.items.map(update) })),
  };
}

function withoutItem(pages: TaskPages, taskId: string): TaskPages {
  return {
    ...pages,
    pages: pages.pages.map((page) => ({
      ...page,
      items: page.items.filter((task) => task.id !== taskId),
    })),
  };
}

/** Write an optimistic change into every cached list, remembering what to restore. */
async function optimistically(
  queryClient: ReturnType<typeof useQueryClient>,
  change: (pages: TaskPages) => TaskPages,
  alsoPatchDetail?: () => void,
): Promise<TaskCacheSnapshot> {
  await queryClient.cancelQueries({ queryKey: taskListKeyPrefix() });
  const previous = queryClient.getQueriesData<TaskPages>({ queryKey: taskListKeyPrefix() });
  queryClient.setQueriesData<TaskPages>({ queryKey: taskListKeyPrefix() }, (pages) =>
    pages ? change(pages) : pages,
  );
  alsoPatchDetail?.();
  return previous;
}

function rollback(
  queryClient: ReturnType<typeof useQueryClient>,
  previous: TaskCacheSnapshot | undefined,
) {
  for (const [key, data] of previous ?? []) queryClient.setQueryData(key, data);
}

/** Every task mutation refetches all cached task lists (any filter/page) and the figures. */
function useInvalidateTasks() {
  const queryClient = useQueryClient();
  return () => invalidateTasks(queryClient);
}

export function useCreateTask() {
  const onSettled = useInvalidateTasks();
  // The composer shows the error on its field.
  return useMutation({ ...createTaskMutation(), meta: { silent: true }, onSettled });
}

export function useUpdateTask() {
  const onSettled = useInvalidateTasks();
  return useMutation({ ...updateTaskMutation(), onSettled });
}

/** Changes a task's status immediately and rolls back if the server rejects it. */
export function useSetTaskStatus() {
  const queryClient = useQueryClient();
  const onSettled = useInvalidateTasks();
  const mutation = useMutation({
    ...updateTaskMutation(),
    onMutate: ({ path, body }) => {
      const taskId = path.taskId;
      const patch = toPatch(body);
      const detailKey = getTaskQueryKey({ path: { taskId } });
      return optimistically(
        queryClient,
        (pages) => mapItems(pages, (task) => (task.id === taskId ? { ...task, ...patch } : task)),
        () => {
          const detail = queryClient.getQueryData<TaskRead>(detailKey);
          if (detail) queryClient.setQueryData<TaskRead>(detailKey, { ...detail, ...patch });
        },
      );
    },
    onError: (_error, _vars, previous) => rollback(queryClient, previous),
    onSettled,
  });
  return {
    ...mutation,
    setStatus: (id: string, status: TaskStatus) =>
      mutation.mutate({ path: { taskId: id }, body: { status } }),
  };
}

/** Removes the task from every cached list immediately, restoring it on failure. */
export function useDeleteTask() {
  const queryClient = useQueryClient();
  const onSettled = useInvalidateTasks();
  return useMutation({
    ...deleteTaskMutation(),
    onMutate: ({ path }) => optimistically(queryClient, (pages) => withoutItem(pages, path.taskId)),
    onError: (_error, _vars, previous) => rollback(queryClient, previous),
    onSettled,
  });
}
