'use client';

import type { TaskStatus } from '@repo/api-client';
import { useTranslation } from '@repo/i18n';

import { Badge, type BadgeProps } from '@/components/reui/badge';

const VARIANTS = {
  TODO: 'secondary',
  IN_PROGRESS: 'info-light',
  DONE: 'success-light',
} as const satisfies Record<TaskStatus, BadgeProps['variant']>;

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const { t } = useTranslation();
  return (
    <Badge variant={VARIANTS[status]} radius="full">
      {t(`tasks.statuses.${status}`)}
    </Badge>
  );
}
