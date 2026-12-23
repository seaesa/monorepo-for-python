'use client';
import { useTranslation } from '@repo/i18n';

import { PageBody, PageHeader } from '@/components/design-system/page-header';

import { TaskComposer } from './task-composer';
import { TaskList } from './task-list';

export function TasksView() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader title={t('tasks.title')} />
      <PageBody>
        <TaskComposer />
        <TaskList />
      </PageBody>{' '}
    </>
  );
}
