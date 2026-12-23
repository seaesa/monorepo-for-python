import type { QueryClient } from '@tanstack/react-query';

import { getTaskStatsQueryKey, listTasksQueryKey } from '@repo/api-client/query';

/** Prefix matching every cached task list (any filter, finite or infinite). */
export function taskListKeyPrefix() {
  const [{ _id }] = listTasksQueryKey();
  return [{ _id }];
}

/** A changed task changes every list and the figures of the overview. */
export async function invalidateTasks(queryClient: QueryClient) {
  const [{ _id }] = getTaskStatsQueryKey();
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: taskListKeyPrefix() }),
    queryClient.invalidateQueries({ queryKey: [{ _id }] }),
  ]);
}
