'use client';
import { useRegisterForm } from '@repo/core/auth';
import { useTranslation } from '@repo/i18n';

import { Text } from '@/components/design-system/text';
import { TextLink } from '@/components/design-system/text-link';
import { FormInput } from '@/components/form/form-input';
import { FormRootError } from '@/components/form/form-root-error';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { routes } from '@/lib/routes';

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
          {form.formState.isSubmitting ? t('auth.register.submitting') : t('auth.register.submit')}
        </Button>
        <div className="text-center">
          <Text size="sm" tone="muted">
            {t('auth.register.haveAccount')}{' '}
            <TextLink href={routes.login()}>{t('auth.register.signIn')}</TextLink>
          </Text>
        </div>
      </FieldGroup>
    </form>
  );
}
