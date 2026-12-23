'use client';
import { useVerifyEmailForm } from '@repo/core/auth';
import { useTranslation } from '@repo/i18n';

import { Text } from '@/components/design-system/text';
import { FormCard } from '@/components/form/form-card';
import { FormInput } from '@/components/form/form-input';
import { FormNotice } from '@/components/form/form-notice';
import { FormRootError } from '@/components/form/form-root-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { routes } from '@/lib/routes';

export function VerifyEmailForm({ token }: { token: string }) {
  const { t } = useTranslation();
  const { form, onSubmit, isDone, isVerifyingLink } = useVerifyEmailForm(token);

  if (isDone) {
    return (
      <FormNotice
        title={t('auth.verify.successTitle')}
        description={t('auth.verify.successDescription')}
        actionLabel={t('auth.verify.continue')}
        href={routes.overview()}
      />
    );
  }

  if (isVerifyingLink) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center gap-2 py-10 text-sm">
          <Spinner />
          <Text size="sm" as="span" tone="muted">
            {t('auth.verify.submitting')}
          </Text>
        </CardContent>
      </Card>
    );
  }

  return (
    <FormCard title={t('auth.verify.title')} description={t('auth.verify.description')}>
      <form onSubmit={onSubmit} noValidate>
        <FieldGroup>
          <FormRootError errors={form.formState.errors} />
          <FormInput
            control={form.control}
            name="token"
            label={t('auth.verify.code')}
            autoComplete="one-time-code"
          />
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Spinner />}
            {form.formState.isSubmitting ? t('auth.verify.submitting') : t('auth.verify.submit')}
          </Button>
        </FieldGroup>
      </form>
    </FormCard>
  );
}
