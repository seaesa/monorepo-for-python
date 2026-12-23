import type { Metadata } from 'next';

import { TaskOverview } from '@/features/tasks/components/task-overview';
import { getServerT } from '@/lib/i18n-server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return { title: t('tasks.overview.title') };
}

export default function OverviewPage() {
  return <TaskOverview />;
}
