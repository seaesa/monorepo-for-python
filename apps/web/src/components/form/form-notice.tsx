import type { Route } from 'next';
import Link from 'next/link';

import { Login08 } from '@/components/blocks/login-08';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface FormNoticeProps {
  title: string;
  description: string;
  actionLabel: string;
  href: Route;
  variant?: 'default' | 'outline';
}

/** The card a form shows instead of itself once it is done (or cannot run): text plus one link. */
export function FormNotice({ title, description, actionLabel, href, variant }: FormNoticeProps) {
  return (
    <Login08 title={title} description={description}>
      <Link href={href} className={cn(buttonVariants({ variant }), 'w-full')}>
        {actionLabel}
      </Link>
    </Login08>
  );
}
