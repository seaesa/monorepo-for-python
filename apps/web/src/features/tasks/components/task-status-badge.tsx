'use client';

import type { TaskStatus } from '@repo/api-client';
import { useTranslation } from '@repo/i18n';

import { ToneBadge } from '@/components/design-system/tone-badge';
import type { Tone } from '@/lib/tone';

const TONES: Record<TaskStatus, Tone> = { TODO: 'neutral', IN_PROGRESS: 'info', DONE: 'success' };

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const { t } = useTranslation();
  return <ToneBadge tone={TONES[status]}>{t(`tasks.statuses.${status}`)}</ToneBadge>;
}
