'use client';
import { useLoginForm } from '@repo/core/auth';
import { useTranslation } from '@repo/i18n';

import { Text } from '@/components/design-system/text';
import { TextLink } from '@/components/design-system/text-link';
import { FormInput } from '@/components/form/form-input';
import { FormRootError } from '@/components/form/form-root-error';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { routes } from '@/lib/routes';

export function LoginForm() {
  const { t } = useTranslation();
  const { form, onSubmit } = useLoginForm();

  return (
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
        <FormInput
          control={form.control}
          name="password"
          label={t('auth.fields.password')}
          type="password"
          autoComplete="current-password"
        />
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting && <Spinner />}
          {form.formState.isSubmitting ? t('auth.login.submitting') : t('auth.login.submit')}
        </Button>
        <div className="text-center">
          <Text size="sm" tone="muted">
            {t('auth.login.noAccount')}{' '}
            <TextLink href={routes.register()}>{t('auth.login.createOne')}</TextLink>
          </Text>
        </div>
        <div className="text-center">
          <TextLink href={routes.forgotPassword()} size="sm" tone="muted">
            {t('auth.login.forgot')}
          </TextLink>
        </div>
      </FieldGroup>
    </form>
  );
}
