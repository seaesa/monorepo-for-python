import { Link } from 'expo-router';
import { View } from 'react-native';

import { useRegisterForm } from '@repo/core/auth';
import { useTranslation } from '@repo/i18n';

import { FormInput } from '@/components/form/form-input';
import { FormRootError } from '@/components/form/form-root-error';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { routes } from '@/lib/routes';

export function RegisterForm() {
  const { t } = useTranslation();
  const { form, onSubmit } = useRegisterForm();

  return (
    <View className="gap-4">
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
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <FormInput
        control={form.control}
        name="password"
        label={t('auth.fields.password')}
        secureTextEntry
      />
      <FormInput
        control={form.control}
        name="confirmPassword"
        label={t('auth.fields.confirmPassword')}
        secureTextEntry
        onSubmitEditing={() => onSubmit()}
      />
      <Button onPress={() => onSubmit()} disabled={form.formState.isSubmitting}>
        <Text>
          {form.formState.isSubmitting ? t('auth.register.submitting') : t('auth.register.submit')}
        </Text>
      </Button>
      <Text className="text-muted-foreground text-center text-sm">
        {t('auth.register.haveAccount')}{' '}
        <Link href={routes.login()} className="text-foreground underline">
          {t('auth.register.signIn')}
        </Link>
      </Text>
    </View>
  );
}
