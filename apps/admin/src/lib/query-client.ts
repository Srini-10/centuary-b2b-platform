import { MutationCache, QueryClient } from '@tanstack/react-query';
import { ApiError } from './api-client';

// The office keeps screens open all day while the Tally connector, the app and other staff change the books, and the API
// has no push channel; so what is on screen is re-read this often while the tab is visible. Only mounted queries poll,
// and a refetch that brings nothing new doesn't re-render. The connector passes a change on within seconds while the
// office is working, so a screen catches up with it within this.
export const LIVE_MS = 10_000;

// Client errors (4xx) are answers, not outages, so only server and network failures retry.
// staleTime is 0 so screens and lists always display current data immediately on navigation or tab focus.
export const createQueryClient = () => {
  const client: QueryClient = new QueryClient({
    // A change that got no answer may have been saved, and one refused as a conflict was made against old data: either way
    // the screen re-reads what it shows, so it reflects what the server holds rather than what was hoped for.
    mutationCache: new MutationCache({
      onError: (error) => {
        if (error instanceof ApiError && (error.unanswered || error.status === 409)) void client.invalidateQueries();
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 0,
        gcTime: 5 * 60_000,
        retry: (failures, error) => failures < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
        refetchInterval: LIVE_MS,
        refetchIntervalInBackground: false,
      },
    },
  });
  return client;
};
