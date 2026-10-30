'use client';

import { Delete02Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useState } from 'react';

import type { TodoRead } from '@repo/api-client';
import { useDeleteTodo, useToggleTodo } from '@repo/core/todos';
import { useTranslation } from '@repo/i18n';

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
import { cn } from '@/lib/utils';

/** The done checkbox of a todo row. */
export function TodoDone({ todo }: { todo: TodoRead }) {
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
export function TodoTitle({ todo }: { todo: TodoRead }) {
  return (
    <div className="max-w-md min-w-0">
      <p className={cn('truncate', todo.completed && 'text-muted-foreground line-through')}>
        {todo.title}
      </p>
      {todo.description ? (
        <p className="truncate text-xs text-muted-foreground">{todo.description}</p>
      ) : null}
    </div>
  );
}

/** Deletes a todo after confirmation. */
export function TodoDelete({ todo }: { todo: TodoRead }) {
  const { t } = useTranslation();
  const deleteTodo = useDeleteTodo();
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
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
              setConfirmOpen(false);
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
