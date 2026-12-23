import { View } from 'react-native';

import { useTaskComposerForm } from '@repo/core/tasks';
import { useTranslation } from '@repo/i18n';

import { Text } from '@/components/design-system/text';
import { FormInput } from '@/components/form/form-input';
import { FormRootError } from '@/components/form/form-root-error';
import { Button } from '@/components/ui/button';

export function TaskComposer() {
  const { t } = useTranslation();
  const { form, onSubmit } = useTaskComposerForm();

  return (
    <View className="gap-2">
      <View className="flex-row items-start gap-2">
        <View className="flex-1">
          <FormInput
            control={form.control}
            name="title"
            placeholder={t('tasks.placeholder')}
            returnKeyType="done"
            onSubmitEditing={() => onSubmit()}
          />
        </View>
        <Button onPress={() => onSubmit()} disabled={form.formState.isSubmitting}>
          <Text>{t('tasks.add')}</Text>
        </Button>
      </View>
      <FormRootError errors={form.formState.errors} />
    </View>
  );
}
