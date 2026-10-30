import { QueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { QUERY_MAX_RETRIES, QUERY_STALE_TIME_MS } from '../config';

// A 4xx is the request's fault: retrying cannot fix it.
const HTTP_CLIENT_ERROR_MIN = 400;
const HTTP_SERVER_ERROR_MIN = 500;

/** Shared React Query defaults: no retries on 4xx, short stale time. */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: QUERY_STALE_TIME_MS,
        retry: (failureCount, error) => {
          const status = isAxiosError(error) ? error.response?.status : undefined;
          if (status && status >= HTTP_CLIENT_ERROR_MIN && status < HTTP_SERVER_ERROR_MIN)
            return false;
          return failureCount < QUERY_MAX_RETRIES;
        },
      },
      mutations: { retry: false },
    },
  });
}
