'use client';

import { useTranslation } from '@repo/i18n';

import { FormCard } from '@/components/form/form-card';

import { LoginForm } from './login-form';
import { RegisterForm } from './register-form';

/** Card wrapper so auth pages (server components) stay free of client-only i18n hooks. */
export function AuthCard({ variant }: { variant: 'login' | 'register' }) {
  const { t } = useTranslation();
  return (
    <FormCard title={t(`auth.${variant}.title`)} description={t(`auth.${variant}.description`)}>
      {variant === 'login' ? <LoginForm /> : <RegisterForm />}
    </FormCard>
  );
}
