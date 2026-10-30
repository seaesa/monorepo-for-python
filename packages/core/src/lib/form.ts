import { getApiError, getFieldErrors } from '@repo/api-client';
import { translateKey } from '@repo/i18n';

/**
 * Translate a backend code: `errors.<code>` (ErrorCode) or `validation.<code>` (Pydantic
 * error type), interpolated with `params`; falls back to the server's English message.
 */
export function translateApiCode(code: string, fallback: string, params?: object | null) {
  const options = params ?? undefined;
  return (
    translateKey(`errors.${code}`, options) ??
    translateKey(`validation.${code}`, options) ??
    fallback
  );
}

/**
 * Push a backend error into a react-hook-form form:
 * - `details[]` (422 validation or domain errors raised with `field=`) → that field,
 * - otherwise → `root.server`.
 * Messages are translated from codes, so wording lives in packages/i18n, not the API.
 * Field paths are camelCase dot paths, identical to RHF names.
 */
export function applyServerErrors(
  error: unknown,
  setError: (name: never, error: { type: string; message: string }) => void,
) {
  const fieldErrors = getFieldErrors(error);
  for (const { field, code, message, params } of fieldErrors) {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- field names come from the server; RHF cannot type them
    setError(field as never, { type: 'server', message: translateApiCode(code, message, params) });
  }
  if (fieldErrors.length) return;
  const { code, message } = getApiError(error);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- RHF types root errors only through the form's generic field values
  setError('root.server' as never, { type: 'server', message: translateApiCode(code, message) });
}
