import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import type { PersistQueryClientProviderProps } from "@tanstack/react-query-persist-client";
import Constants from "expo-constants";
import * as Updates from "expo-updates";

const CACHE_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7;

/**
 * Spread into a query's options to keep its last result on the device, so the
 * app opens on it while the API wakes up. Only for the user's own core data:
 * never friends' libraries or searches.
 */
export const PERSISTED_QUERY = {
    meta: { persist: true },
    // At least the max age: a query collected from memory also leaves the
    // stored copy.
    gcTime: CACHE_MAX_AGE_MS,
};

export const cachePersister = createAsyncStoragePersister({
    storage: AsyncStorage,
    key: "query_cache",
});

export const persistOptions: PersistQueryClientProviderProps["persistOptions"] =
    {
        persister: cachePersister,
        maxAge: CACHE_MAX_AGE_MS,
        // Another bundle may expect another data shape: start afresh.
        buster: Updates.updateId ?? Constants.expoConfig?.version ?? "",
        hydrateOptions: {
            defaultOptions: { queries: { gcTime: CACHE_MAX_AGE_MS } },
        },
        dehydrateOptions: {
            // On data rather than status: a failed refresh keeps the last result.
            shouldDehydrateQuery: (query) =>
                query.meta?.persist === true && query.state.data !== undefined,
            shouldDehydrateMutation: () => false,
        },
    };
