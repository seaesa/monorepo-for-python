import { ArrowDownRight01Icon, ArrowUpRight01Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';

import { Badge } from '@/components/reui/badge';

interface TrendBadgeProps {
  /** Percent against the earlier period. */
  change: number;
  /** Whether a rise is good news (`up`), bad news (`down`), or neither. */
  goodDirection?: 'up' | 'down';
}

/** A change in percent, with its direction in an arrow as well as in colour. */
export function TrendBadge({ change, goodDirection }: TrendBadgeProps) {
  const isRise = change >= 0;
  const isGood = isRise === (goodDirection === 'up');
  const judged = isGood ? 'success-light' : 'destructive-light';
  return (
    <Badge variant={goodDirection && change !== 0 ? judged : 'secondary'} radius="full">
      <HugeiconsIcon icon={isRise ? ArrowUpRight01Icon : ArrowDownRight01Icon} />
      {isRise ? '+' : ''}
      {change}%
    </Badge>
  );
}
