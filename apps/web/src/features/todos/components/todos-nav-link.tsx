'use client';
import { useTranslation } from '@repo/i18n';

import { TextLink } from '@/components/design-system/text-link';
import { routes } from '@/lib/routes';

export function TodosNavLink() {
  const { t } = useTranslation();
  return (
    <TextLink href={routes.todos()} isStrong>
      {t('todos.tab')}
    </TextLink>
  );
}
