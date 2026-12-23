import { cva } from 'class-variance-authority';
import type { ReactNode } from 'react';

import { Badge } from '@/components/ui/badge';
import type { Tone } from '@/lib/tone';

const toneBadgeVariants = cva('', {
  variants: {
    tone: {
      neutral: 'bg-muted text-muted-foreground',
      brand: 'bg-primary/10 text-primary',
      info: 'bg-info/10 text-info dark:bg-info/20',
      success: 'bg-success/10 text-success dark:bg-success/20',
      warning: 'bg-warning/10 text-warning dark:bg-warning/20',
      danger: 'bg-destructive/10 text-destructive dark:bg-destructive/20',
    } satisfies Record<Tone, string>,
  },
});

/** A state in its colour: a status, a change, a count that needs attention. */
export function ToneBadge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <Badge variant="secondary" className={toneBadgeVariants({ tone })}>
      {children}
    </Badge>
  );
}
