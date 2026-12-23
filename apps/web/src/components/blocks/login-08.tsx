import type { ReactNode } from 'react';

import { Text } from '@/components/design-system/text';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { SITE_NAME } from '@/lib/site';

interface Login08Props {
  title: string;
  description: string;
  children: ReactNode;
  /** The way to a sibling screen, on the strip under the card, e.g. "No account? Create one". */
  footer?: ReactNode;
}

/** The card every signed-out screen sits in: brand mark, centered title, the form, then the way
 * to a sibling screen. Adapted from @blocks-so/login-08. */
export function Login08({ title, description, children, footer }: Login08Props) {
  return (
    <Card className={footer ? 'pb-0' : undefined}>
      <CardHeader className="my-2 justify-items-center gap-1 text-center">
        <div
          aria-hidden
          className="mb-3 flex size-12 items-center justify-center rounded-xl bg-primary text-xl font-semibold text-primary-foreground"
        >
          {SITE_NAME.charAt(0)}
        </div>
        <Text as="h1" size="2xl" weight="semibold" isHeading className="text-balance">
          {title}
        </Text>
        <Text size="sm" tone="muted" className="text-pretty">
          {description}
        </Text>
      </CardHeader>
      <CardContent>{children}</CardContent>
      {footer ? <CardFooter className="justify-center border-t py-4">{footer}</CardFooter> : null}
    </Card>
  );
}
