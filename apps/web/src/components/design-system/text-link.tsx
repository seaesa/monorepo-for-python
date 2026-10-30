import { cva, type VariantProps } from 'class-variance-authority';
import Link, { type LinkProps } from 'next/link';
import type { AnchorHTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

const textLinkVariants = cva('underline-offset-4', {
  variants: {
    size: { xs: 'text-xs', sm: 'text-sm', inherit: '' },
    tone: { default: 'text-foreground', muted: 'text-muted-foreground', primary: 'text-primary' },
    weight: { normal: '', medium: 'font-medium' },
    /** Underlined only on hover: a name in a list or table that opens its record. */
    isSubtle: { true: 'hover:underline', false: 'underline' },
    isStrong: { true: 'font-semibold no-underline' },
  },
  defaultVariants: { size: 'inherit', tone: 'default', isSubtle: false },
});

// Generic over the route, so a typed route (`typedRoutes`) built at runtime still checks.
type TextLinkProps<Route> = LinkProps<Route> &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps<Route>> &
  VariantProps<typeof textLinkVariants>;

/** A link inside text. A link that looks like a button is `<Button render={<Link />}>`.
 * `className` is layout only; repo/feature-markup refuses a look there. */
export function TextLink<Route>({
  size,
  tone,
  weight,
  isSubtle,
  isStrong,
  className,
  ...props
}: TextLinkProps<Route>) {
  const look = textLinkVariants({ size, tone, weight, isSubtle, isStrong });
  return <Link className={cn(look, className)} {...props} />;
}
