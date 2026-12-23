import { MutationCache, QueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { QUERY_MAX_RETRIES, QUERY_STALE_TIME_MS } from '../config';

import { translateError } from './form';

// A 4xx is the request's fault: retrying cannot fix it.
const HTTP_CLIENT_ERROR_MIN = 400;
const HTTP_SERVER_ERROR_MIN = 500;

interface QueryClientOptions {
  /** Shows a failed action (web: toast, mobile: alert), already translated. Failed loads are not
   * reported: the screen itself shows them, with a retry. */
  onError?: (message: string) => void;
}

/** Shared React Query defaults: no retries on 4xx, short stale time, no action fails unseen. */
export function createQueryClient({ onError }: QueryClientOptions = {}) {
  return new QueryClient({
    mutationCache: new MutationCache({
      onError: (error, _variables, _onMutateResult, mutation) => {
        if (!mutation.meta?.silent) onError?.(translateError(error));
      },
    }),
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

declare module '@tanstack/react-query' {
  interface Register {
    /** `silent`: the caller shows the error itself (a form, on its fields) or it does not matter. */
    mutationMeta: { silent?: boolean };
  }
}
