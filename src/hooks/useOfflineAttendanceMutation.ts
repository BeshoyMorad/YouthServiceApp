import { useMutation, useQueryClient } from "@tanstack/react-query";
import { upsertSheet } from "@/api/client";
import { DB_SHEETS } from "@/constants/api";
import { QUERY_KEYS } from "@/constants/query-keys";
import { YouthLog, ApiResponse } from "@/types";
import { generateLogId } from "@/utils/general";
import { toISODateString, parseLocalDate } from "@/utils/date";
import { SyncManager } from "@/store/SyncManager";

export interface OfflineMutationResult<T> extends ApiResponse<T> {
  offlineQueued?: boolean;
}

export type AttendanceMutationVariables =
  | YouthLog[]
  | { date: string; logs: YouthLog[] };

/**
 * Normalizes input date and logs ensuring consistent YYYY-MM-DD format
 * and deterministic IDs ({youth_id}_{YYYY-MM-DD}).
 */
const normalizeMutationPayload = (variables: AttendanceMutationVariables) => {
  let targetDate = "";
  let rawLogs: YouthLog[] = [];

  if (Array.isArray(variables)) {
    rawLogs = variables;
    targetDate = variables[0]?.date || "";
  } else {
    targetDate = variables.date;
    rawLogs = variables.logs;
  }

  const normalizedDate =
    typeof targetDate === "string" && targetDate.match(/^\d{4}-\d{2}-\d{2}$/)
      ? targetDate
      : toISODateString(parseLocalDate(targetDate || new Date()));

  const formattedLogs: YouthLog[] = rawLogs.map((log) => ({
    ...log,
    date: normalizedDate,
    id: generateLogId(log.youth_id, normalizedDate),
  }));

  return { date: normalizedDate, logs: formattedLogs };
};

/**
 * Offline-first mutation hook for Attendance Logs with optimistic UI updates.
 *
 * 1. Enforces deterministic ID format: {youth_id}_{YYYY-MM-DD} to guarantee
 *    idempotency and eliminate duplicate records during concurrent syncs.
 * 2. Immediately updates React Query cache via setQueryData for 0ms UI latency.
 * 3. Enqueues to SyncManager if offline or if network fails, ensuring background sync
 *    without throwing errors to the user.
 * 4. Never invalidates cache when queued offline to prevent resetting UI to stale server data.
 */
export const useOfflineAttendanceMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<
    OfflineMutationResult<YouthLog[]>,
    Error,
    AttendanceMutationVariables,
    { previousLogs?: YouthLog[]; date: string; formattedLogs: YouthLog[] }
  >({
    onMutate: async (variables: AttendanceMutationVariables) => {
      const { date, logs: formattedLogs } = normalizeMutationPayload(variables);
      if (!date) return { date: "", formattedLogs: [] };

      const queryKey = QUERY_KEYS.youthLogsByDate(date);

      // Cancel any outgoing refetches so they don't overwrite optimistic update
      await queryClient.cancelQueries({ queryKey });

      // Snapshot the previous value for potential rollback
      const previousLogs = queryClient.getQueryData<YouthLog[]>(queryKey) || [];

      // Optimistically update cache indexed by youth_id
      queryClient.setQueryData<YouthLog[]>(queryKey, (old = []) => {
        const map = new Map<string, YouthLog>();
        // Index old logs by youth_id
        old.forEach((item) => {
          map.set(String(item.youth_id), item);
        });
        // Overwrite with newly saved logs by youth_id
        formattedLogs.forEach((item) => {
          map.set(String(item.youth_id), item);
        });
        return Array.from(map.values());
      });

      return { previousLogs, date, formattedLogs };
    },

    mutationFn: async (
      variables: AttendanceMutationVariables
    ): Promise<OfflineMutationResult<YouthLog[]>> => {
      const { date, logs: formattedLogs } = normalizeMutationPayload(variables);
      const isOnline = SyncManager.isOnline();

      if (!isOnline) {
        // Device is offline: enqueue directly
        await SyncManager.enqueue({
          sheet: DB_SHEETS.youthLogs,
          action: "upsert",
          payload: formattedLogs,
          queryKeysToInvalidate: [
            QUERY_KEYS.youthLogs,
            QUERY_KEYS.youthLogsByDate(date),
            QUERY_KEYS.dashboardStats,
          ],
        });

        return {
          success: true,
          offlineQueued: true,
          data: formattedLogs,
        };
      }

      // Device is online: try sending directly
      try {
        const response = await upsertSheet<YouthLog[]>(
          DB_SHEETS.youthLogs,
          formattedLogs
        );
        return { ...response, offlineQueued: false, data: formattedLogs };
      } catch (error) {
        console.warn(
          "[useOfflineAttendanceMutation] Network request failed. Falling back to offline queue:",
          error
        );

        // Network error occurred mid-flight: fallback to queue
        await SyncManager.enqueue({
          sheet: DB_SHEETS.youthLogs,
          action: "upsert",
          payload: formattedLogs,
          queryKeysToInvalidate: [
            QUERY_KEYS.youthLogs,
            QUERY_KEYS.youthLogsByDate(date),
            QUERY_KEYS.dashboardStats,
          ],
        });

        return {
          success: true,
          offlineQueued: true,
          data: formattedLogs,
        };
      }
    },

    onSuccess: (_result, _variables, context) => {
      // Re-affirm query cache with saved logs
      if (context?.date && context.formattedLogs.length > 0) {
        const queryKey = QUERY_KEYS.youthLogsByDate(context.date);
        queryClient.setQueryData<YouthLog[]>(queryKey, (old = []) => {
          const map = new Map<string, YouthLog>();
          old.forEach((item) => map.set(String(item.youth_id), item));
          context.formattedLogs.forEach((item) =>
            map.set(String(item.youth_id), item)
          );
          return Array.from(map.values());
        });
      }
    },

    onError: (err, _variables, context) => {
      console.error("[useOfflineAttendanceMutation] Mutation failed:", err);
      // Roll back cache to previous state if error occurred
      if (context?.date && context.previousLogs) {
        queryClient.setQueryData(
          QUERY_KEYS.youthLogsByDate(context.date),
          context.previousLogs
        );
      }
    },

    onSettled: (data, _error, _variables, context) => {
      // CRITICAL: Only invalidate if the mutation succeeded live on the server!
      // When offlineQueued is true, invalidating will trigger a network fetch
      // that overwrites our optimistic updates with stale server data.
      if (!data?.offlineQueued && SyncManager.isOnline() && context?.date) {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.youthLogsByDate(context.date),
        });
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboardStats });
      }
    },
  });
};
