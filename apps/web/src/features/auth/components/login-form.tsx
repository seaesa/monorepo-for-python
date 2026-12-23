'use client';
import { useLoginForm } from '@repo/core/auth';
import { useTranslation } from '@repo/i18n';

import { TextLink } from '@/components/design-system/text-link';
import { FormInput } from '@/components/form/form-input';
import { FormRootError } from '@/components/form/form-root-error';
import { PasswordField } from '@/components/form/password-field';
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
        <PasswordField
          control={form.control}
          name="password"
          label={t('auth.fields.password')}
          autoComplete="current-password"
          labelAction={
            <TextLink href={routes.forgotPassword()} size="sm" tone="muted" isSubtle>
              {t('auth.login.forgot')}
            </TextLink>
          }
        />
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting && <Spinner />}
          {form.formState.isSubmitting ? t('auth.login.submitting') : t('auth.login.submit')}
        </Button>
      </FieldGroup>
    </form>
  );
}
