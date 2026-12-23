'use client';

import type { TaskStatus } from '@repo/api-client';
import { TASK_STATUSES } from '@repo/core/tasks';
import { useTranslation } from '@repo/i18n';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { TaskStatusBadge } from './task-status-badge';

export function TaskStatusSelect({
  value,
  onChange,
  disabled,
}: {
  value: TaskStatus;
  onChange: (status: TaskStatus) => void;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  const items = TASK_STATUSES.map((status) => ({
    value: status,
    label: t(`tasks.statuses.${status}`),
  }));
  return (
    <Select
      items={items}
      value={value}
      disabled={disabled}
      onValueChange={(next) => next && onChange(next)}
    >
      <SelectTrigger size="sm" aria-label={t('tasks.columns.status')}>
        <SelectValue>
          <TaskStatusBadge status={value} />
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            <TaskStatusBadge status={item.value} />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
