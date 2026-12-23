'use client';

import { ViewIcon, ViewOffSlashIcon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useState, type ReactNode } from 'react';
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';

import { translateMessage, useTranslation } from '@repo/i18n';

import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group';

interface PasswordFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  autoComplete: 'current-password' | 'new-password';
  /** Beside the label, e.g. the link to reset a forgotten password. */
  labelAction?: ReactNode;
}

/** `FormInput` for a password, with a button that shows what was typed. */
export function PasswordField<T extends FieldValues>({
  control,
  name,
  label,
  autoComplete,
  labelAction,
}: PasswordFieldProps<T>) {
  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <div className="flex items-center justify-between gap-2">
            <FieldLabel htmlFor={name}>{label}</FieldLabel>
            {labelAction}
          </div>
          <InputGroup>
            <InputGroupInput
              {...field}
              value={field.value ?? ''}
              id={name}
              type={isVisible ? 'text' : 'password'}
              autoComplete={autoComplete}
              aria-invalid={fieldState.invalid}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-xs"
                aria-controls={name}
                aria-label={t(isVisible ? 'auth.fields.hidePassword' : 'auth.fields.showPassword')}
                onClick={() => setIsVisible((visible) => !visible)}
              >
                <HugeiconsIcon icon={isVisible ? ViewOffSlashIcon : ViewIcon} />
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
          <FieldError>{translateMessage(fieldState.error?.message)}</FieldError>
        </Field>
      )}
    />
  );
}
