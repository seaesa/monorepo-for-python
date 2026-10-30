import { Icon as BaseIcon, type IconProps } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

const TONES = {
  default: '',
  muted: 'text-muted-foreground',
  destructive: 'text-destructive',
} as const;

/** The project's Icon: colour through `tone`; `className` is for size and layout only. */
export function Icon({
  tone = 'default',
  className,
  ...props
}: IconProps & { tone?: keyof typeof TONES }) {
  return <BaseIcon className={cn(TONES[tone], className)} {...props} />;
}
