import { isAxiosError, type AxiosError, type InternalAxiosRequestConfig } from 'axios';

import { client } from './gen/client.gen';
import { refreshToken } from './gen/sdk.gen';
import type { ErrorCode, ErrorResponse, FieldError, TokenPair } from './gen/types.gen';

/** Storage-agnostic token access; each app wires it to its own auth store. */
export interface TokenStore {
  getAccessToken: () => string | null | undefined;
  getRefreshToken: () => string | null | undefined;
  setTokens: (tokens: TokenPair) => void;
  clear: () => void;
}

export interface ApiClientOptions {
  baseURL: string;
  tokens: TokenStore;
  /** Sent with every request, e.g. `X-App-Version` from the mobile app. */
  headers?: Record<string, string>;
  /** Called for every failed request after the refresh retry, before the caller sees it. */
  onError?: (error: ApiError) => void;
}

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

const HTTP_UNAUTHORIZED = 401;

let refreshing: Promise<string | null> | null = null;

/** Single-flight refresh: concurrent 401s share one `/auth/refresh` call. */
function refreshAccessToken(tokens: TokenStore): Promise<string | null> {
  refreshing ??= (async () => {
    const current = tokens.getRefreshToken();
    if (!current) return null;
    try {
      const { data } = await refreshToken({
        body: { refreshToken: current },
        throwOnError: true,
      });
      tokens.setTokens(data);
      return data.accessToken;
    } catch (error) {
      // Only a rejected token ends the session; a network blip or 5xx keeps it for the next try.
      if (isAxiosError(error) && error.response?.status === HTTP_UNAUTHORIZED) tokens.clear();
      return null;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

let interceptorIds: { request: number; response: number } | null = null;
let activeTokens: TokenStore | null = null;

/**
 * Refresh the access token now (shared single-flight with the 401 interceptor). Used by
 * non-HTTP transports, e.g. the realtime socket after an "unauthorized" handshake.
 */
export function refreshSession(): Promise<string | null> {
  return activeTokens ? refreshAccessToken(activeTokens) : Promise.resolve(null);
}

/** Call once at app start (web: providers, mobile: root layout). Idempotent. */
export function configureApiClient({ baseURL, tokens, headers, onError }: ApiClientOptions) {
  client.setConfig({ baseURL, headers });
  activeTokens = tokens;
  const axios = client.instance;

  if (interceptorIds) {
    axios.interceptors.request.eject(interceptorIds.request);
    axios.interceptors.response.eject(interceptorIds.response);
  }

  const request = axios.interceptors.request.use((config) => {
    const token = tokens.getAccessToken();
    if (token) config.headers.set('Authorization', `Bearer ${token}`);
    return config;
  });

  const response = axios.interceptors.response.use(undefined, async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined;
    if (!config || !shouldRefresh(error, config)) {
      onError?.(getApiError(error));
      throw error;
    }
    config._retry = true;
    const accessToken = await refreshAccessToken(tokens);
    if (!accessToken) {
      onError?.(getApiError(error));
      throw error;
    }
    config.headers.set('Authorization', `Bearer ${accessToken}`);
    return axios.request(config);
  });

  interceptorIds = { request, response };
}

/** 401 codes that mean "the access token is missing or stale", as opposed to a wrong password. */
const SESSION_ERROR_CODES: readonly ErrorCode[] = ['unauthorized', 'invalid_token'];
/** Endpoints whose 401 is about a token in the body; refreshing would not help (or would loop). */
const NO_REFRESH_PATHS = ['/auth/refresh', '/auth/reset-password', '/auth/verify-email'];

/** Refresh once per request, only for an expired session on an authenticated endpoint. */
function shouldRefresh(error: AxiosError, config: RetriableConfig): boolean {
  const code = getApiError(error).code;
  return (
    error.response?.status === HTTP_UNAUTHORIZED &&
    !config._retry &&
    SESSION_ERROR_CODES.some((sessionCode) => sessionCode === code) &&
    !NO_REFRESH_PATHS.some((path) => config.url?.endsWith(path))
  );
}

/** Backend codes plus the two the client produces itself (no response / unknown shape). */
export type ClientErrorCode = ErrorCode | 'network_error' | 'unknown_error';

export type ApiError = Omit<ErrorResponse, 'code'> & { code: ClientErrorCode };

/** Normalised error from the backend `ErrorResponse` envelope. */
export function getApiError(error: unknown): ApiError {
  // The body is whatever the server (or a proxy in front of it) sent: check it before trusting it.
  if (isAxiosError<ErrorResponse | undefined>(error)) {
    const data = error.response?.data;
    if (data?.code) return data;
    if (!error.response) return { code: 'network_error', message: 'Cannot reach the server' };
  }
  return { code: 'unknown_error', message: 'Something went wrong' };
}

/** Field-level errors (422 validation, or domain errors raised with `field=`). */
export function getFieldErrors(error: unknown): FieldError[] {
  return getApiError(error).details ?? [];
}
