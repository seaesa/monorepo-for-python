import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';

/** Refetch when a screen regains focus (React Query's window-focus refetch has no RN equivalent). */
export function useRefreshOnFocus(refetch: () => unknown) {
  const isFirstFocusRef = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (isFirstFocusRef.current) {
        isFirstFocusRef.current = false;
        return;
      }
      refetch();
    }, [refetch]),
  );
}
