import type { z } from 'zod';

import { zTaskCreate } from '@repo/api-client/zod';

export const taskFormSchema = zTaskCreate.pick({ title: true, description: true, dueAt: true });

export type TaskFormValues = z.infer<typeof taskFormSchema>;
