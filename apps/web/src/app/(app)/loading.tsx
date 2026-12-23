import { PageBody } from '@/components/design-system/page-header';
import { TaskListSkeleton } from '@/features/tasks/components/task-list-skeleton';
import { getServerT } from '@/lib/i18n-server';

/** Shown while an `(app)` route's data is still streaming in. */
export default async function AppLoading() {
  const t = await getServerT();

  return (
    <PageBody>
      <span role="status" className="sr-only">
        {t('common.loading')}
      </span>
      <TaskListSkeleton />
    </PageBody>
  );
}
