import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type FieldValues, type UseFormProps } from 'react-hook-form';
import type { z } from 'zod';

import { applyServerErrors } from '../lib/form';

/**
 * `useForm` pre-wired with a Zod schema (usually one generated from the backend). Errors appear on
 * submit, then follow the typing: entering and leaving a field is not a mistake yet.
 */
export function useZodForm<TInput extends FieldValues, TOutput extends FieldValues>(
  schema: z.ZodType<TOutput, TInput>,
  props?: Omit<UseFormProps<TInput, unknown, TOutput>, 'resolver'>,
) {
  return useForm<TInput, unknown, TOutput>({
    resolver: zodResolver(schema),
    ...props,
  });
}

type ApiFormOptions<TInput extends FieldValues, TOutput extends FieldValues, TResult> = Omit<
  UseFormProps<TInput, unknown, TOutput>,
  'resolver'
> & {
  submit: (values: TOutput) => Promise<TResult>;
  onSuccess?: (result: TResult, values: TOutput) => void;
};

/**
 * A form that submits to the API: client validation from `schema`, then `submit`; a rejected
 * submit is routed to fields / `root.server` by `applyServerErrors`. Screens only render.
 */
export function useApiForm<TInput extends FieldValues, TOutput extends FieldValues, TResult>(
  schema: z.ZodType<TOutput, TInput>,
  { submit, onSuccess, ...props }: ApiFormOptions<TInput, TOutput, TResult>,
) {
  const form = useZodForm(schema, props);
  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const result = await submit(values);
      onSuccess?.(result, values);
    } catch (error) {
      applyServerErrors(error, form);
    }
  });
  return { form, onSubmit };
}
