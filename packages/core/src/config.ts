/**
 * Client-side tunables shared by web and mobile. Values owned by the backend (page sizes,
 * transport paths, validation limits) come from the generated contract instead, never from here.
 */

/** React Query: how long fetched data counts as fresh before a background refetch. */
export const QUERY_STALE_TIME_MS = 30_000;
/** React Query: retries for network / 5xx failures (4xx are never retried). */
export const QUERY_MAX_RETRIES = 2;

/** Lists: a pause in typing this long before the search box queries. */
export const SEARCH_DEBOUNCE_MS = 300;

/** Files: a stalled connection never ends by itself on a phone, so an upload gives up after this. */
export const UPLOAD_TIMEOUT_MS = 5 * 60_000;

/** Keys of persisted stores. Changing one logs every user out / resets their preferences. */
export const STORAGE_KEYS = {
  auth: 'auth',
  preferences: 'preferences',
} as const;
