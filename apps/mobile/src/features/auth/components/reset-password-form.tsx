import { Link, useRouter } from 'expo-router';
import { View } from 'react-native';

import { useResetPasswordForm } from '@repo/core/auth';
import { useTranslation } from '@repo/i18n';

import { Text } from '@/components/design-system/text';
import { FormInput } from '@/components/form/form-input';
import { FormNotice } from '@/components/form/form-notice';
import { FormRootError } from '@/components/form/form-root-error';
import { Button } from '@/components/ui/button';
import { routes } from '@/lib/routes';

/** The reset code is editable because the email also prints it for copy-paste into the app. */
export function ResetPasswordForm({ token = '' }: { token?: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { form, onSubmit, isDone } = useResetPasswordForm(token);

  if (isDone) {
    return (
      <FormNotice
        title={t('auth.reset.successTitle')}
        description={t('auth.reset.successDescription')}
        actionLabel={t('auth.forgot.backToLogin')}
        onAction={() => router.replace(routes.login())}
      />
    );
  }

  return (
    <View className="gap-4">
      <FormRootError errors={form.formState.errors} />
      <FormInput
        control={form.control}
        name="token"
        label={t('auth.verify.code')}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <FormInput
        control={form.control}
        name="password"
        label={t('auth.fields.password')}
        secureTextEntry
        autoComplete="new-password"
      />
      <FormInput
        control={form.control}
        name="confirmPassword"
        label={t('auth.fields.confirmPassword')}
        secureTextEntry
        autoComplete="new-password"
        onSubmitEditing={() => onSubmit()}
      />
      <Button onPress={() => onSubmit()} disabled={form.formState.isSubmitting}>
        <Text>
          {form.formState.isSubmitting ? t('auth.reset.submitting') : t('auth.reset.submit')}
        </Text>
      </Button>
      <Link
        href={routes.forgotPassword()}
        className="text-center text-sm text-muted-foreground underline"
      >
        {t('auth.reset.requestNew')}
      </Link>
    </View>
  );
}
