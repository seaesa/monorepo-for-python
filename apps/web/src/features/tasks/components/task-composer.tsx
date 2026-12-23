'use client';

import { Controller } from 'react-hook-form';
import { toast } from 'sonner';

import { fromLocalDateTimeInput, toLocalDateTimeInput } from '@repo/core';
import { useTaskComposerForm } from '@repo/core/tasks';
import { useTranslation } from '@repo/i18n';

import { FormInput } from '@/components/form/form-input';
import { FormRootError } from '@/components/form/form-root-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function TaskComposer() {
  const { t } = useTranslation();
  const { form, onSubmit } = useTaskComposerForm({
    onCreated: () => toast.success(t('tasks.added')),
  });

  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-start gap-2" noValidate>
      <div className="min-w-48 flex-1">
        <FormInput control={form.control} name="title" placeholder={t('tasks.placeholder')} />
      </div>
      <Controller
        control={form.control}
        name="dueAt"
        render={({ field }) => (
          <Input
            type="datetime-local"
            className="w-auto"
            aria-label={t('tasks.columns.due')}
            value={toLocalDateTimeInput(field.value)}
            onChange={(event) => field.onChange(fromLocalDateTimeInput(event.target.value))}
          />
        )}
      />
      <Button type="submit" disabled={form.formState.isSubmitting}>
        {t('tasks.add')}
      </Button>
      <div className="basis-full empty:hidden">
        <FormRootError errors={form.formState.errors} />
      </div>
    </form>
  );
}
