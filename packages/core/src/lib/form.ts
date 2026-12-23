import type { z } from 'zod';

import { getApiError, getFieldErrors } from '@repo/api-client';
import { i18n, translateKey, type TranslationKey } from '@repo/i18n';

/** What an unknown code reads as; the server's English message is for logs, never the screen. */
type Fallback = 'errors.unknown_error' | 'validation.value_error';

/**
 * Translate a backend code: `errors.<code>` (ErrorCode) or `validation.<code>` (Pydantic
 * error type), interpolated with `params`; a code we have no text for reads as `fallback`.
 */
export function translateApiCode(code: string, fallback: Fallback, params?: object | null): string {
  const options = params ?? undefined;
  return (
    translateKey(`errors.${code}`, options) ??
    translateKey(`validation.${code}`, options) ??
    i18n.t(fallback)
  );
}

/** Text for any failed request, for a toast or an alert. */
export function translateError(error: unknown): string {
  return translateApiCode(getApiError(error).code, 'errors.unknown_error');
}

/** The text for a zod issue: a key of `validation` and its params. */
function issueText(issue: z.core.$ZodRawIssue): [TranslationKey, object?] {
  const isText = 'origin' in issue && issue.origin === 'string';
  if (issue.code === 'too_small') return tooSmallText(isText, issue.minimum);
  if (issue.code === 'too_big') {
    return isText
      ? ['validation.string_too_long', { max_length: issue.maximum }]
      : ['validation.less_than_equal', { le: issue.maximum }];
  }
  if (issue.code === 'invalid_type' && issue.input == null) return ['validation.missing'];
  if (issue.code === 'invalid_format' && issue.format === 'email') {
    return ['validation.invalid_email'];
  }
  return ['validation.value_error'];
}

/** An empty required text is missing, not "too short". */
function tooSmallText(isText: boolean, minimum: unknown): [TranslationKey, object?] {
  if (!isText) return ['validation.greater_than_equal', { ge: minimum }];
  return minimum === 1
    ? ['validation.missing']
    : ['validation.string_too_short', { min_length: minimum }];
}

/**
 * Zod's built-in issues in our own words, the same `validation.<code>` texts the API's errors
 * use ("This field is required", not "expected string to have >=1 characters").
 */
export const zodErrorMap: z.core.$ZodErrorMap = (issue) => translateKey(...issueText(issue));

/**
 * Push a backend error into a react-hook-form form:
 * - `details[]` (422 validation or domain errors raised with `field=`) → that field,
 * - otherwise, or when the form has no such field to show it on → `root.server`.
 * Messages are translated from codes, so wording lives in packages/i18n, not the API.
 * Field paths are camelCase dot paths, identical to RHF names.
 */
export function applyServerErrors(
  error: unknown,
  form: {
    setError: (name: never, error: { type: string; message: string }) => void;
    getValues: () => object;
  },
) {
  const values = form.getValues();
  const fieldErrors = getFieldErrors(error).filter(({ field }) =>
    Object.hasOwn(values, field.split('.')[0] ?? ''),
  );
  for (const { field, code, params } of fieldErrors) {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- field names come from the server; RHF cannot type them
    form.setError(field as never, {
      type: 'server',
      message: translateApiCode(code, 'validation.value_error', params),
    });
  }
  if (fieldErrors.length) return;
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- RHF types root errors only through the form's generic field values
  form.setError('root.server' as never, { type: 'server', message: translateError(error) });
}
