import { resolveLocale, useTranslation, type Locale } from '@repo/i18n';

/** The locale currently rendered (preference or detected). Re-renders on change. */
export function useLocale(): Locale {
  return resolveLocale(useTranslation().i18n.language);
}
