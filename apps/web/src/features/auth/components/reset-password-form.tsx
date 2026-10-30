'use client';

import { useResetPasswordForm } from '@repo/core/auth';
import { useTranslation } from '@repo/i18n';

import { FormCard } from '@/components/form/form-card';
import { FormInput } from '@/components/form/form-input';
import { FormNotice } from '@/components/form/form-notice';
import { FormRootError } from '@/components/form/form-root-error';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { routes } from '@/lib/routes';

export function ResetPasswordForm({ token }: { token: string }) {
  const { t } = useTranslation();
  const { form, onSubmit, isDone } = useResetPasswordForm(token);

  if (!token) {
    return (
      <FormNotice
        title={t('auth.reset.title')}
        description={t('auth.reset.invalidToken')}
        actionLabel={t('auth.reset.requestNew')}
        href={routes.forgotPassword()}
        variant="outline"
      />
    );
  }

  if (isDone) {
    return (
      <FormNotice
        title={t('auth.reset.successTitle')}
        description={t('auth.reset.successDescription')}
        actionLabel={t('auth.forgot.backToLogin')}
        href={routes.login()}
      />
    );
  }

  return (
    <FormCard title={t('auth.reset.title')} description={t('auth.reset.description')}>
      <form onSubmit={onSubmit} noValidate>
        <FieldGroup>
          <FormRootError errors={form.formState.errors} />
          <FormInput
            control={form.control}
            name="password"
            label={t('auth.fields.password')}
            type="password"
            autoComplete="new-password"
          />
          <FormInput
            control={form.control}
            name="confirmPassword"
            label={t('auth.fields.confirmPassword')}
            type="password"
            autoComplete="new-password"
          />
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Spinner />}
            {form.formState.isSubmitting ? t('auth.reset.submitting') : t('auth.reset.submit')}
          </Button>
        </FieldGroup>
      </form>
    </FormCard>
  );
}
