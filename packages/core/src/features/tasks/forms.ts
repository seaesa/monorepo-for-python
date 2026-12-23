import { useApiForm } from '#/hooks/use-api-form';

import { useCreateTask } from './hooks';
import { taskFormSchema } from './schemas';

/** Create form; resets after a successful create so the next task can be typed straight away. */
export function useTaskComposerForm({ onCreated }: { onCreated?: () => void } = {}) {
  const createTask = useCreateTask();
  const apiForm = useApiForm(taskFormSchema, {
    defaultValues: { title: '', dueAt: null },
    submit: (body) => createTask.mutateAsync({ body }),
    onSuccess: () => {
      apiForm.form.reset();
      onCreated?.();
    },
  });
  return apiForm;
}
