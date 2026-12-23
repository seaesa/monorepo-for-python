import type { Metadata } from 'next';
import { Suspense } from 'react';

import { TasksView } from '@/features/tasks/components/tasks-view';
import { getServerT } from '@/lib/i18n-server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return { title: t('tasks.title') };
}

// The list reads its filters from the URL on the client, so the page is static around it.
export default function TasksPage() {
  return (
    <Suspense>
      <TasksView />
    </Suspense>
  );
}
