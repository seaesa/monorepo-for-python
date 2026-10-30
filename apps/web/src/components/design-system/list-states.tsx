'use client';

import { useTranslation } from '@repo/i18n';

import { Button } from '@/components/ui/button';
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';

interface ListStatesProps {
  isPending: boolean;
  isError: boolean;
  isEmpty: boolean;
  onRetry: () => void;
  /** Placeholder rows shaped like the list, shown while the first page loads. */
  skeleton: React.ReactNode;
  errorTitle: string;
  emptyTitle: string;
  emptyDescription?: string;
  children: React.ReactNode;
}

/** Every list's loading, error and empty states, so no screen ships without them: the skeleton,
 * an error with retry, or the empty block; the list itself otherwise. */
export function ListStates({
  isPending,
  isError,
  isEmpty,
  onRetry,
  skeleton,
  errorTitle,
  emptyTitle,
  emptyDescription,
  children,
}: ListStatesProps) {
  const { t } = useTranslation();
  if (isPending) return skeleton;
  if (isError) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>{errorTitle}</EmptyTitle>
          <Button variant="outline" onClick={onRetry}>
            {t('common.retry')}
          </Button>
        </EmptyHeader>
      </Empty>
    );
  }
  if (isEmpty) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>{emptyTitle}</EmptyTitle>
          {emptyDescription ? <EmptyDescription>{emptyDescription}</EmptyDescription> : null}
        </EmptyHeader>
      </Empty>
    );
  }
  return children;
}

interface FilterTabsProps<K extends string> {
  options: readonly { key: K }[];
  value: K;
  onChange: (key: K) => void;
  label: (key: K) => string;
}

/** A row of toggle buttons for one list filter. */
export function FilterTabs<K extends string>({
  options,
  value,
  onChange,
  label,
}: FilterTabsProps<K>) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(({ key }) => (
        <Button
          key={key}
          size="sm"
          variant={value === key ? 'secondary' : 'ghost'}
          aria-pressed={value === key}
          onClick={() => onChange(key)}
        >
          {label(key)}
        </Button>
      ))}
    </div>
  );
}
