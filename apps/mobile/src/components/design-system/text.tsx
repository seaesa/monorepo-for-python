import type { ComponentProps } from 'react';

import { Text as BaseText } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type BaseProps = ComponentProps<typeof BaseText>;
type BaseVariant = NonNullable<BaseProps['variant']>;

// Treatments the generated Text does not ship. A new one is added here, never as a className.
const OWN_VARIANTS = {
  title: 'text-2xl font-semibold',
  strong: 'font-medium',
  label: 'text-sm font-medium',
  caption: 'text-sm',
  meta: 'text-xs',
} as const;

type OwnVariant = keyof typeof OWN_VARIANTS;

// Applied after a parent's TextClassContext (a Button's text colour), so an explicit tone wins.
const TONES = {
  default: '',
  muted: 'text-muted-foreground',
  primary: 'text-primary',
  destructive: 'text-destructive',
} as const;

export type TextTone = keyof typeof TONES;

function isOwnVariant(variant: BaseVariant | OwnVariant): variant is OwnVariant {
  return Object.hasOwn(OWN_VARIANTS, variant);
}

/**
 * The project's Text: the generated variants plus `OWN_VARIANTS`, a `tone` for colour and
 * `struck` for finished items. Screens import this one, never `@/components/ui/text`.
 */
export function Text({
  variant = 'default',
  tone = 'default',
  struck = false,
  className,
  ...props
}: Omit<BaseProps, 'variant'> & {
  variant?: BaseVariant | OwnVariant;
  tone?: TextTone;
  struck?: boolean;
}) {
  const own = isOwnVariant(variant);
  return (
    <BaseText
      variant={own ? 'default' : variant}
      className={cn(own && OWN_VARIANTS[variant], TONES[tone], struck && 'line-through', className)}
      {...props}
    />
  );
}
