import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000, // 30s: data is "fresh" for this long, no refetch on remount
      gcTime: 5 * 60 * 1000, // 5m in-memory cache only (avoid persisting student PII in localStorage)
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});
