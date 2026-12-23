'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { useState } from 'react';
import { toast } from 'sonner';

import { createQueryClient, setupCore } from '@repo/core';
import { handleAuthStorageChange } from '@repo/core/auth';
import { useRealtimeConnection } from '@repo/core/realtime';

import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from '@/components/ui/sonner';
import { PreferencesSync } from '@/features/preferences/components/preferences-sync';
import { env } from '@/lib/env';

if (typeof window !== 'undefined') {
  void setupCore({
    apiUrl: env.NEXT_PUBLIC_API_URL,
    storage: window.localStorage,
    detectLocale: () => navigator.language,
  });
  window.addEventListener('storage', (event) => handleAuthStorageChange(event.key));
}

/** One toast per message: three failed clicks are not three toasts. */
const showError = (message: string) => toast.error(message, { id: message });

function RealtimeConnection() {
  useRealtimeConnection();
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => createQueryClient({ onError: showError }));

  return (
    <NuqsAdapter>
      <QueryClientProvider client={queryClient}>
        <RealtimeConnection />
        <ThemeProvider>
          <PreferencesSync />
          {children}
          <Toaster richColors position="top-right" />
        </ThemeProvider>
        {env.NODE_ENV === 'development' && <ReactQueryDevtools buttonPosition="bottom-left" />}
      </QueryClientProvider>
    </NuqsAdapter>
  );
}
