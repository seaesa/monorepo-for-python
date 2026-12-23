import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { applyServerErrors, translateApiCode, zodErrorMap } from './form';

/** The shape `isAxiosError` recognises, so no real HTTP call is needed. */
function apiError(data: unknown) {
  return { isAxiosError: true, response: { data } };
}

function setErrorSpy() {
  return vi.fn<(name: string, error: { type: string; message: string }) => void>();
}

const VALUES = { email: '', password: '' };

describe('translateApiCode', () => {
  it('translates a backend error code', () => {
    expect(translateApiCode('email_taken', 'errors.unknown_error')).toBe(
      'This email is already registered',
    );
  });

  it('translates a pydantic error type with its params', () => {
    expect(translateApiCode('string_too_short', 'validation.value_error', { min_length: 8 })).toBe(
      'Must be at least 8 characters',
    );
  });

  it('reads as a general error, not the server message, for an unknown code', () => {
    expect(translateApiCode('not_a_real_code', 'errors.unknown_error')).toBe(
      'Something went wrong',
    );
  });
});

describe('applyServerErrors', () => {
  it('puts a field error on that field', () => {
    const setError = setErrorSpy();

    applyServerErrors(
      apiError({
        code: 'email_taken',
        message: 'Email already registered',
        details: [
          {
            field: 'email',
            code: 'email_taken',
            message: 'Email already registered',
            params: null,
          },
        ],
      }),
      { setError, getValues: () => VALUES },
    );

    expect(setError).toHaveBeenCalledExactlyOnceWith('email', {
      type: 'server',
      message: 'This email is already registered',
    });
  });

  it('puts a 422 validation error on its dot path', () => {
    const setError = setErrorSpy();

    applyServerErrors(
      apiError({
        code: 'validation_error',
        message: 'Please check the highlighted fields',
        details: [
          {
            field: 'password',
            code: 'string_too_short',
            message: 'String should have at least 8 characters',
            params: { min_length: 8 },
          },
        ],
      }),
      { setError, getValues: () => VALUES },
    );

    expect(setError).toHaveBeenCalledExactlyOnceWith('password', {
      type: 'server',
      message: 'Must be at least 8 characters',
    });
  });

  it('puts an error without details on root.server', () => {
    const setError = setErrorSpy();

    applyServerErrors(
      apiError({ code: 'invalid_credentials', message: 'Invalid email or password' }),
      { setError, getValues: () => VALUES },
    );

    expect(setError).toHaveBeenCalledExactlyOnceWith('root.server', {
      type: 'server',
      message: 'Invalid email or password',
    });
  });

  it('treats a network failure as a root error', () => {
    const setError = setErrorSpy();

    applyServerErrors(
      { isAxiosError: true, response: undefined },
      { setError, getValues: () => VALUES },
    );

    expect(setError).toHaveBeenCalledExactlyOnceWith('root.server', {
      type: 'server',
      message: 'Cannot reach the server. Check your connection.',
    });
  });

  it('shows an error on a field the form does not have above the form', () => {
    const setError = setErrorSpy();

    applyServerErrors(
      apiError({
        code: 'validation_error',
        message: 'Please check the highlighted fields',
        details: [{ field: 'token', code: 'missing', message: 'Field required', params: null }],
      }),
      { setError, getValues: () => VALUES },
    );

    expect(setError).toHaveBeenCalledExactlyOnceWith('root.server', {
      type: 'server',
      message: 'Please check the highlighted fields',
    });
  });
});

describe('zodErrorMap', () => {
  const messageFor = (schema: z.ZodType, value: unknown) =>
    schema.safeParse(value, { error: zodErrorMap }).error?.issues[0]?.message;

  it.each([
    ['an empty required text', z.string().min(1), '', 'This field is required'],
    ['a missing value', z.string(), undefined, 'This field is required'],
    ['a wrong type', z.string(), 3, 'Invalid value'],
    ['a short text', z.string().min(8), 'a', 'Must be at least 8 characters'],
    ['a long text', z.string().max(2), 'abc', 'Must be at most 2 characters'],
    ['a bad email', z.email(), 'abc', 'Enter a valid email address'],
    ['another bad format', z.uuid(), 'abc', 'Invalid value'],
    ['a small number', z.number().min(1), 0, 'Must be at least 1'],
    ['a large number', z.number().max(1), 2, 'Must be at most 1'],
    ['an unknown choice', z.enum(['a']), 'b', 'Invalid value'],
  ])('words %s for people', (_case, schema, value, message) => {
    expect(messageFor(schema, value)).toBe(message);
  });
});
