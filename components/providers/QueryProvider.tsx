"use client";

import { useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { PreferencesProvider } from "@/components/providers/PreferencesProvider";
import { refreshAuthTokens } from "@/lib/api/client";
import { getMsUntilAccessRefresh, subscribeAuthChange } from "@/lib/api/token-storage";

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        gcTime: 5 * 60_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);

  // Sync proactive token refresh timer with backend accessTokenExpiresAt
  useEffect(() => {
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const scheduleRefresh = () => {
      if (timerId) {
        clearTimeout(timerId);
        timerId = null;
      }

      const ms = getMsUntilAccessRefresh(30);
      if (ms === null) return;

      timerId = setTimeout(async () => {
        await refreshAuthTokens();
      }, ms);
    };

    scheduleRefresh();
    const unsubscribe = subscribeAuthChange(scheduleRefresh);

    return () => {
      unsubscribe();
      if (timerId) clearTimeout(timerId);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <PreferencesProvider>
        {children}
        <Toaster position="top-right" richColors closeButton duration={3500} />
      </PreferencesProvider>
    </QueryClientProvider>
  );
}
