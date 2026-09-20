import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";

/**
 * AsyncStorage persister for TanStack Query.
 * Persists cached query data locally so the app loads immediately
 * with the last known data when opened offline.
 */
export const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: "YOUTH_SERVICE_QUERY_CACHE_V1",
  throttleTime: 1000,
});
