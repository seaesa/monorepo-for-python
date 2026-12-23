'use client';

import { useTranslation } from '@repo/i18n';

import { Login08 } from '@/components/blocks/login-08';
import { Text } from '@/components/design-system/text';
import { TextLink } from '@/components/design-system/text-link';
import { routes } from '@/lib/routes';

import { LoginForm } from './login-form';
import { RegisterForm } from './register-form';

/** Card wrapper so auth pages (server components) stay free of client-only i18n hooks. */
export function AuthCard({ variant }: { variant: 'login' | 'register' }) {
  const { t } = useTranslation();
  const isLogin = variant === 'login';
  return (
    <Login08
      title={t(`auth.${variant}.title`)}
      description={t(`auth.${variant}.description`)}
      footer={
        <Text size="sm" tone="muted">
          {t(isLogin ? 'auth.login.noAccount' : 'auth.register.haveAccount')}{' '}
          <TextLink
            href={isLogin ? routes.register() : routes.login()}
            tone="primary"
            weight="medium"
            isSubtle
          >
            {t(isLogin ? 'auth.login.createOne' : 'auth.register.signIn')}
          </TextLink>
        </Text>
      }
    >
      {isLogin ? <LoginForm /> : <RegisterForm />}
    </Login08>
  );
}
