import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { cva } from 'class-variance-authority';
import type { ReactNode } from 'react';

import { IconTile } from '@/components/reui/icon-tile';
import { Card, CardAction, CardContent, CardHeader } from '@/components/ui/card';
import type { Tone } from '@/lib/tone';
import { cn } from '@/lib/utils';

import { Text } from './text';

const tileVariants = cva('', {
  variants: {
    tone: {
      neutral: 'text-muted-foreground',
      brand: 'text-primary',
      info: 'text-info',
      success: 'text-success',
      warning: 'text-warning',
      danger: 'text-destructive',
    } satisfies Record<Tone, string>,
  },
});

interface StatCardProps {
  label: string;
  value: ReactNode;
  icon: IconSvgElement;
  tone?: Tone;
  /** Beside the figure: a `TrendBadge` or a `ToneBadge`. */
  badge?: ReactNode;
  /** One line that says what the figure is measured against. */
  note?: ReactNode;
  /** The one figure the screen is about: tinted with the brand colour. */
  isFeatured?: boolean;
  /** Under the figure: a `Progress`. */
  children?: ReactNode;
}

/** One figure: what it is, how much, and what it compares with. A bare number in a plain card says
 * nothing, so every figure on a screen goes through here. */
export function StatCard({
  label,
  value,
  icon,
  tone = 'brand',
  badge,
  note,
  isFeatured = false,
  children,
}: StatCardProps) {
  return (
    <Card size="sm" className={cn(isFeatured && 'bg-linear-to-br from-primary/10 to-card')}>
      <CardHeader>
        <Text as="span" size="sm" tone="muted" weight="medium">
          {label}
        </Text>
        <CardAction>
          <IconTile variant="soft" size="sm" className={tileVariants({ tone })}>
            <HugeiconsIcon icon={icon} />
          </IconTile>
        </CardAction>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-2">
          <Text as="span" size="3xl" weight="semibold" isNumeric isTight>
            {value}
          </Text>
          {badge}
        </div>
        {note ? (
          <Text size="xs" tone="muted">
            {note}
          </Text>
        ) : null}
        {children}
      </CardContent>
    </Card>
  );
}
