'use client';

import Link from 'next/link';

import { useForgotPasswordForm } from '@repo/core/auth';
import { useTranslation } from '@repo/i18n';

import { FormCard } from '@/components/form/form-card';
import { FormInput } from '@/components/form/form-input';
import { FormNotice } from '@/components/form/form-notice';
import { FormRootError } from '@/components/form/form-root-error';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { routes } from '@/lib/routes';

export function ForgotPasswordForm() {
  const { t } = useTranslation();
  const { form, onSubmit, sentTo } = useForgotPasswordForm();

  if (sentTo) {
    return (
      <FormNotice
        title={t('auth.forgot.sentTitle')}
        description={t('auth.forgot.sentDescription', { email: sentTo })}
        actionLabel={t('auth.forgot.backToLogin')}
        href={routes.login()}
        variant="outline"
      />
    );
  }

  return (
    <FormCard title={t('auth.forgot.title')} description={t('auth.forgot.description')}>
      <form onSubmit={onSubmit} noValidate>
        <FieldGroup>
          <FormRootError errors={form.formState.errors} />
          <FormInput
            control={form.control}
            name="email"
            label={t('auth.fields.email')}
            type="email"
            autoComplete="email"
          />
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Spinner />}
            {form.formState.isSubmitting ? t('auth.forgot.submitting') : t('auth.forgot.submit')}
          </Button>
          <Link
            href={routes.login()}
            className="text-center text-sm text-muted-foreground underline underline-offset-4"
          >
            {t('auth.forgot.backToLogin')}
          </Link>
        </FieldGroup>
      </form>
    </FormCard>
  );
}
