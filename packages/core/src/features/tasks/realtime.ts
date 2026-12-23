import { getTaskQueryKey } from '@repo/api-client/query';

import type { RealtimeHandlers } from '#/realtime/types';

import { invalidateTasks } from './keys';

/** Keep caches in sync when tasks change on another device/tab. */
export const tasksRealtime: RealtimeHandlers = {
  'tasks.changed': ({ action, id, task }, queryClient) => {
    const detailKey = getTaskQueryKey({ path: { taskId: id } });
    if (action === 'deleted') queryClient.removeQueries({ queryKey: detailKey });
    else if (task) queryClient.setQueryData(detailKey, task);
    void invalidateTasks(queryClient);
  },
};
