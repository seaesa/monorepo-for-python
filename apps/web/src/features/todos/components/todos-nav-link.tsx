'use client';

import Link from 'next/link';

import { useTranslation } from '@repo/i18n';

import { routes } from '@/lib/routes';

export function TodosNavLink() {
  const { t } = useTranslation();
  return (
    <Link href={routes.todos()} className="font-semibold">
      {t('todos.tab')}
    </Link>
  );
}
