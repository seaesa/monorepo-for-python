import { cva, type VariantProps } from 'class-variance-authority';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

const textVariants = cva('', {
  variants: {
    size: {
      xs: 'text-xs',
      sm: 'text-sm',
      base: 'text-base',
      lg: 'text-lg',
      xl: 'text-xl',
      '2xl': 'text-2xl',
      '3xl': 'text-3xl',
    },
    tone: {
      default: 'text-foreground',
      muted: 'text-muted-foreground',
      primary: 'text-primary',
      destructive: 'text-destructive',
    },
    weight: { normal: 'font-normal', medium: 'font-medium', semibold: 'font-semibold' },
    /** The display face, for page and section titles. */
    isHeading: { true: 'font-heading' },
    isMono: { true: 'font-mono' },
    isTruncated: { true: 'truncate' },
    isStruck: { true: 'line-through' },
    isItalic: { true: 'italic' },
    /** Capitalise the first letter only, e.g. a weekday name from Intl. */
    isCapitalized: { true: 'first-letter:uppercase' },
    /** Digits of one width, for figures that line up or change. */
    isNumeric: { true: 'tracking-tight tabular-nums' },
    isTight: { true: 'leading-tight' },
    /** Underlined while the pointer is over the enclosing `group`, e.g. a tile that is a link. */
    isLinkLabel: { true: 'group-hover:underline' },
  },
});

interface TextProps extends VariantProps<typeof textVariants> {
  as?: 'p' | 'span' | 'div' | 'h1' | 'h2' | 'h3' | 'h4' | 'dl' | 'dt' | 'dd' | 'li' | 'ul';
  /** Layout only (margin, width, alignment…); repo/feature-markup refuses a look here. */
  className?: string;
  /** Shown on hover, e.g. the full text of a truncated line. */
  title?: string;
  /** `alert` or `status` when the text announces a change to screen readers. */
  role?: 'alert' | 'status';
  children: ReactNode;
}

/** Every piece of text on a screen. Its size, tone and weight come from here, never a class. A
 * variant left out inherits from the parent, as a plain element would. */
export function Text({ as: Tag = 'p', className, title, role, children, ...look }: TextProps) {
  return (
    <Tag className={cn(textVariants(look), className)} title={title} role={role}>
      {children}
    </Tag>
  );
}
