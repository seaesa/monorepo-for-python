import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { View } from 'react-native';

import { translateMessage, useTranslation } from '@repo/i18n';

import { Text } from '@/components/design-system/text';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

// UI is not shared across platforms (AGENTS.md); this mirrors the web FormInput on purpose.
/* jscpd:ignore-start */
type FormInputProps<T extends FieldValues> = Omit<
  React.ComponentProps<typeof Input>,
  'value' | 'onChangeText' | 'onBlur'
> & {
  control: Control<T>;
  name: FieldPath<T>;
  label?: string;
};

/** RNR `Input` bound to react-hook-form, with label and translated error text. */
export function FormInput<T extends FieldValues>({
  control,
  name,
  label,
  ...props
}: FormInputProps<T>) {
  useTranslation(); // re-render error messages when the language changes
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <View className="gap-2">
          {label && <Label nativeID={name}>{label}</Label>}
          <Input
            aria-labelledby={name}
            aria-invalid={fieldState.invalid}
            className={fieldState.invalid ? 'border-destructive' : undefined}
            value={field.value ?? ''}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            ref={field.ref}
            {...props}
          />
          {fieldState.error && (
            <Text variant="caption" tone="destructive">
              {translateMessage(fieldState.error.message)}
            </Text>
          )}
        </View>
      )}
    />
  );
}
/* jscpd:ignore-end */
