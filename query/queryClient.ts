import { QueryClient } from "@tanstack/react-query";
import { ApiError, ApiTimeoutError } from "../lib/api";

const MAX_RETRIES = 2;

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 1000 * 60 * 5,
            // A 4xx (not found, not allowed…) won't change on retry: only network
            // failures and 5xx are worth another round trip.
            // Nor after a timeout: the user has waited enough, the error state offers to retry.
            retry: (failureCount, error) =>
                !(error instanceof ApiError && error.status < 500) &&
                !(error instanceof ApiTimeoutError) &&
                failureCount < MAX_RETRIES,
        },
    },
});
