'use client';

import {
  Alert02Icon,
  CheckmarkCircle02Icon,
  Task01Icon,
  TaskAdd01Icon,
} from '@hugeicons/core-free-icons';

import type { TaskStats } from '@repo/api-client';
import { percentOf, weeklyTrend } from '@repo/core';
import { useTaskStats } from '@repo/core/tasks';
import { useTranslation } from '@repo/i18n';

import { ListStates } from '@/components/design-system/list-states';
import { PageBody, PageHeader } from '@/components/design-system/page-header';
import { StatCard } from '@/components/design-system/stat-card';
import { TrendBadge } from '@/components/design-system/trend-badge';
import { WeekChart } from '@/components/design-system/week-chart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';

import { RecentTasks } from './recent-tasks';

export function TaskOverview() {
  const { t } = useTranslation();
  const stats = useTaskStats();
  return (
    <>
      <PageHeader title={t('tasks.overview.title')} description={t('tasks.overview.description')} />
      <PageBody>
        <ListStates
          isPending={stats.isPending}
          isError={stats.isLoadingError}
          isEmpty={false}
          onRetry={() => void stats.refetch()}
          skeleton={<Skeleton className="h-36" />}
          errorTitle={t('tasks.overview.loadError')}
          emptyTitle=""
        >
          {stats.data ? <TaskFigures stats={stats.data} /> : null}
        </ListStates>
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="grid lg:col-span-2">
            {stats.data ? <CreatedPerDay days={stats.data.createdByDay} /> : null}
            {stats.isPending ? <Skeleton className="h-80" /> : null}
          </div>
          <RecentTasks />
        </div>
      </PageBody>
    </>
  );
}

function CreatedPerDay({ days }: { days: TaskStats['createdByDay'] }) {
  const { t, i18n } = useTranslation();
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>{t('tasks.overview.perDay')}</CardTitle>
      </CardHeader>
      <CardContent>
        <WeekChart
          // The day names follow the language: draw the chart again when it changes.
          key={i18n.language}
          days={days}
          labels={{
            current: t('tasks.overview.lastSevenDays'),
            previous: t('tasks.overview.sevenDaysBefore'),
          }}
        />
      </CardContent>
    </Card>
  );
}

function TaskFigures({ stats }: { stats: TaskStats }) {
  const { t } = useTranslation();
  const { TODO, IN_PROGRESS, DONE } = stats.byStatus;
  const open = TODO + IN_PROGRESS;
  const donePercent = percentOf(DONE, open + DONE);
  const { thisWeek, change } = weeklyTrend(stats.createdByDay.map((day) => day.count));
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        isFeatured
        label={t('tasks.overview.created')}
        value={thisWeek}
        icon={TaskAdd01Icon}
        badge={change === null ? null : <TrendBadge change={change} />}
        note={t(change === null ? 'tasks.overview.noComparison' : 'tasks.overview.versusLastWeek')}
      />
      <StatCard
        label={t('tasks.overview.overdue')}
        value={stats.overdue}
        icon={Alert02Icon}
        tone={stats.overdue > 0 ? 'danger' : 'success'}
        note={t(stats.overdue > 0 ? 'tasks.overview.overdueNote' : 'tasks.overview.onTime')}
      />
      <StatCard
        label={t('tasks.overview.open')}
        value={open}
        icon={Task01Icon}
        tone="info"
        note={t('tasks.overview.openNote', { count: IN_PROGRESS })}
      />
      <StatCard
        label={t('tasks.overview.done')}
        value={DONE}
        icon={CheckmarkCircle02Icon}
        tone="success"
        note={t('tasks.overview.doneNote', { percent: donePercent })}
      >
        <Progress value={donePercent} aria-label={t('tasks.overview.done')} />
      </StatCard>
    </div>
  );
}
