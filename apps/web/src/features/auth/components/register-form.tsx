'use client';
import { useRegisterForm } from '@repo/core/auth';
import { useTranslation } from '@repo/i18n';

import { FormInput } from '@/components/form/form-input';
import { FormRootError } from '@/components/form/form-root-error';
import { PasswordField } from '@/components/form/password-field';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';

export function RegisterForm() {
  const { t } = useTranslation();
  const { form, onSubmit } = useRegisterForm();

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <FormRootError errors={form.formState.errors} />
        <FormInput
          control={form.control}
          name="fullName"
          label={t('auth.fields.fullName')}
          autoComplete="name"
        />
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
          autoComplete="new-password"
        />
        <PasswordField
          control={form.control}
          name="confirmPassword"
          label={t('auth.fields.confirmPassword')}
          autoComplete="new-password"
        />
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting && <Spinner />}
          {form.formState.isSubmitting ? t('auth.register.submitting') : t('auth.register.submit')}
        </Button>
      </FieldGroup>
    </form>
  );
}
