'use client';
import { useCurrentUser, useResendVerification } from '@repo/core/auth';
import { useTranslation } from '@repo/i18n';

import { Text } from '@/components/design-system/text';
import { Alert, AlertDescription, AlertTitle } from '@/components/reui/alert';
import { Button } from '@/components/ui/button';

/** Soft gate: an unverified account can sign in, but business endpoints stay locked. */
export function UnverifiedBanner() {
  const { t } = useTranslation();
  const { data: user } = useCurrentUser();
  const resend = useResendVerification();

  if (!user || user.emailVerified) return null;

  return (
    <div className="p-4 md:px-6">
      <Alert>
        <AlertTitle>{t('auth.banner.title')}</AlertTitle>
        <AlertDescription>
          <div className="mb-3">
            <Text size="sm">{t('auth.banner.description', { email: user.email })}</Text>
          </div>
          <Button
            size="sm"
            variant="outline"
            disabled={resend.isPending}
            onClick={() => resend.mutate({ body: { email: user.email } })}
          >
            {resend.isSuccess ? t('auth.banner.resent') : t('auth.banner.resend')}
          </Button>
        </AlertDescription>
      </Alert>
    </div>
  );
}
