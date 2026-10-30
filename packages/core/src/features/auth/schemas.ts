import { z } from 'zod';

import {
  zChangePasswordRequest,
  zDeleteAccountRequest,
  zEmailRequest,
  zLoginRequest,
  zResetPasswordRequest,
  zUserCreate,
  zVerifyEmailRequest,
} from '@repo/api-client/zod';

// The message is an i18n key, rendered via translateMessage.
const PASSWORDS_MISMATCH = {
  message: 'validation.passwordsMismatch',
  path: ['confirmPassword'],
};

// Generated from the backend (same constraints as Pydantic); extend only for UI-only fields.
export const loginSchema = zLoginRequest;

export const registerSchema = zUserCreate
  .extend({ confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, PASSWORDS_MISMATCH);

export const forgotPasswordSchema = zEmailRequest;

export const resetPasswordSchema = zResetPasswordRequest
  .extend({ confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, PASSWORDS_MISMATCH);

export const changePasswordSchema = zChangePasswordRequest
  .extend({ confirmPassword: z.string() })
  .refine((v) => v.newPassword === v.confirmPassword, PASSWORDS_MISMATCH);

export const deleteAccountSchema = zDeleteAccountRequest;

export const verifyEmailSchema = zVerifyEmailRequest;

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
export type DeleteAccountValues = z.infer<typeof deleteAccountSchema>;
