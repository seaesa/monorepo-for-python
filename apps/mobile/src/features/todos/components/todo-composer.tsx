import { View } from 'react-native';

import { useTodoComposerForm } from '@repo/core/todos';
import { useTranslation } from '@repo/i18n';

import { Text } from '@/components/design-system/text';
import { FormInput } from '@/components/form/form-input';
import { Button } from '@/components/ui/button';

export function TodoComposer() {
  const { t } = useTranslation();
  const { form, onSubmit } = useTodoComposerForm();

  return (
    <View className="flex-row items-start gap-2">
      <View className="flex-1">
        <FormInput
          control={form.control}
          name="title"
          placeholder={t('todos.placeholder')}
          returnKeyType="done"
          onSubmitEditing={() => onSubmit()}
        />
      </View>
      <Button onPress={() => onSubmit()} disabled={form.formState.isSubmitting}>
        <Text>{t('todos.add')}</Text>
      </Button>
    </View>
  );
}
