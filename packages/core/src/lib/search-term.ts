import type { ZodType } from 'zod';

/** The trimmed search text when the API accepts it (its generated rule), else no filter: text
 * the API would reject lists everything instead of failing the request. */
export function searchTerm(rule: ZodType, text: string): string | undefined {
  const trimmed = text.trim();
  return trimmed && rule.safeParse(trimmed).success ? trimmed : undefined;
}
