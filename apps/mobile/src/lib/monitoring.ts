import * as Sentry from '@sentry/react-native';

import { env } from './env';

/** Share of production requests traced; everything is traced elsewhere. */
const PRODUCTION_TRACES_SAMPLE_RATE = 0.1;

/** Reporting is off without a DSN. Call before anything else can throw. */
export function initMonitoring() {
  Sentry.init({
    dsn: env.EXPO_PUBLIC_SENTRY_DSN,
    enabled: Boolean(env.EXPO_PUBLIC_SENTRY_DSN),
    environment: env.EXPO_PUBLIC_APP_ENV,
    tracesSampleRate: env.EXPO_PUBLIC_APP_ENV === 'production' ? PRODUCTION_TRACES_SAMPLE_RATE : 1,
    sendDefaultPii: false,
  });
}
