import type { Metadata } from 'next';
import { Suspense } from 'react';

import { TodosView } from '@/features/todos/components/todos-view';
import { getServerT } from '@/lib/i18n-server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return { title: t('todos.title') };
}

// The list reads its filters from the URL on the client, so the page is static around it.
export default function TodosPage() {
  return (
    <Suspense>
      <TodosView />
    </Suspense>
  );
}
