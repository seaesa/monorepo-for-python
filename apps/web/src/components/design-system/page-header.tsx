import type { ReactNode } from 'react';

import { SidebarTrigger } from '@/components/ui/sidebar';

import { Text } from './text';

interface PageHeaderProps {
  title: string;
  /** What the page is for, on the same line; left out on phones. */
  description?: string;
  /** Buttons at the end of the bar. */
  actions?: ReactNode;
}

/** The bar at the top of every signed-in page: the menu toggle, the title and the main actions. */
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className="sticky top-0 z-10 flex min-h-14 flex-wrap items-center gap-3 border-b bg-card px-4 py-2 md:px-6">
      <SidebarTrigger className="-ml-1" />
      <Text as="h1" size="lg" weight="semibold" isHeading isTight>
        {title}
      </Text>
      {description ? (
        <Text size="sm" tone="muted" className="max-sm:hidden">
          {description}
        </Text>
      ) : null}
      {actions ? <div className="ml-auto flex items-center gap-2">{actions}</div> : null}
    </header>
  );
}

/** Everything under the bar, with the padding every page shares. */
export function PageBody({ children }: { children: ReactNode }) {
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">{children}</div>;
}
