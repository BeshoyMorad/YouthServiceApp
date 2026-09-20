import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchSheet, postSheet, deleteSheet } from "@/api/client";
import { DB_SHEETS } from "@/constants/api";
import { QUERY_KEYS } from "@/constants/query-keys";
import { VisitRecord, ApiResponse } from "@/types";
import { generateVisitId } from "@/utils/general";
import { SyncManager } from "@/store/SyncManager";

export const useAllVisits = () => {
  return useQuery<VisitRecord[], Error>({
    queryKey: QUERY_KEYS.visits,
    queryFn: async () => {
      return fetchSheet<VisitRecord>(DB_SHEETS.visits);
    },
  });
};

export const useVisits = (servantId: string | number | undefined) => {
  return useQuery<VisitRecord[], Error>({
    queryKey: QUERY_KEYS.visitsByServant(servantId || ""),
    queryFn: async () => {
      if (!servantId) return [];
      const allVisits = await fetchSheet<VisitRecord>(DB_SHEETS.visits);
      return allVisits
        .filter((v) => String(v.servant_id) === String(servantId))
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    },
    enabled: !!servantId,
  });
};

export const useAddVisit = () => {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<VisitRecord>, Error, VisitRecord, { previousVisits?: VisitRecord[] }>({
    onMutate: async (visitData: VisitRecord) => {
      const queryKey = QUERY_KEYS.visitsByServant(visitData.servant_id);
      await queryClient.cancelQueries({ queryKey });
      const previousVisits = queryClient.getQueryData<VisitRecord[]>(queryKey) || [];

      const record: VisitRecord = {
        ...visitData,
        id: visitData.id || generateVisitId(),
      };

      queryClient.setQueryData<VisitRecord[]>(queryKey, (old = []) => [
        record,
        ...old.filter((v) => v.id !== record.id),
      ]);

      return { previousVisits };
    },

    mutationFn: async (visitData: VisitRecord) => {
      const record: VisitRecord = {
        ...visitData,
        id: visitData.id || generateVisitId(),
      };

      if (!SyncManager.isOnline()) {
        await SyncManager.enqueue({
          sheet: DB_SHEETS.visits,
          action: "upsert",
          payload: record,
          queryKeysToInvalidate: [
            QUERY_KEYS.visitsByServant(record.servant_id),
            QUERY_KEYS.visits,
          ],
        });
        return { success: true, data: record };
      }

      try {
        return await postSheet<VisitRecord>(DB_SHEETS.visits, record);
      } catch (error) {
        console.warn("[useAddVisit] Network error, enqueuing offline:", error);
        await SyncManager.enqueue({
          sheet: DB_SHEETS.visits,
          action: "upsert",
          payload: record,
          queryKeysToInvalidate: [
            QUERY_KEYS.visitsByServant(record.servant_id),
            QUERY_KEYS.visits,
          ],
        });
        return { success: true, data: record };
      }
    },

    onError: (_err, variables, context) => {
      if (context?.previousVisits) {
        queryClient.setQueryData(
          QUERY_KEYS.visitsByServant(variables.servant_id),
          context.previousVisits
        );
      }
    },

    onSettled: (_data, _err, variables) => {
      if (SyncManager.isOnline()) {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.visitsByServant(variables.servant_id),
        });
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.visits });
      }
    },
  });
};

export const useUpdateVisit = () => {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<VisitRecord>, Error, VisitRecord, { previousVisits?: VisitRecord[] }>({
    onMutate: async (visitData: VisitRecord) => {
      const queryKey = QUERY_KEYS.visitsByServant(visitData.servant_id);
      await queryClient.cancelQueries({ queryKey });
      const previousVisits = queryClient.getQueryData<VisitRecord[]>(queryKey) || [];

      queryClient.setQueryData<VisitRecord[]>(queryKey, (old = []) =>
        old.map((v) => (v.id === visitData.id ? visitData : v))
      );

      return { previousVisits };
    },

    mutationFn: async (visitData: VisitRecord) => {
      if (!SyncManager.isOnline()) {
        await SyncManager.enqueue({
          sheet: DB_SHEETS.visits,
          action: "upsert",
          payload: visitData,
          queryKeysToInvalidate: [
            QUERY_KEYS.visitsByServant(visitData.servant_id),
            QUERY_KEYS.visits,
          ],
        });
        return { success: true, data: visitData };
      }

      try {
        return await postSheet<VisitRecord>(DB_SHEETS.visits, visitData);
      } catch (error) {
        console.warn("[useUpdateVisit] Network error, enqueuing offline:", error);
        await SyncManager.enqueue({
          sheet: DB_SHEETS.visits,
          action: "upsert",
          payload: visitData,
          queryKeysToInvalidate: [
            QUERY_KEYS.visitsByServant(visitData.servant_id),
            QUERY_KEYS.visits,
          ],
        });
        return { success: true, data: visitData };
      }
    },

    onError: (_err, variables, context) => {
      if (context?.previousVisits) {
        queryClient.setQueryData(
          QUERY_KEYS.visitsByServant(variables.servant_id),
          context.previousVisits
        );
      }
    },

    onSettled: (_data, _err, variables) => {
      if (SyncManager.isOnline()) {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.visitsByServant(variables.servant_id),
        });
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.visits });
      }
    },
  });
};

export const useDeleteVisit = () => {
  const queryClient = useQueryClient();

  return useMutation<
    ApiResponse<boolean>,
    Error,
    { id: string; servant_id: string | number },
    { previousVisits?: VisitRecord[] }
  >({
    onMutate: async ({ id, servant_id }) => {
      const queryKey = QUERY_KEYS.visitsByServant(servant_id);
      await queryClient.cancelQueries({ queryKey });
      const previousVisits = queryClient.getQueryData<VisitRecord[]>(queryKey) || [];

      queryClient.setQueryData<VisitRecord[]>(queryKey, (old = []) =>
        old.filter((v) => v.id !== id)
      );

      return { previousVisits };
    },

    mutationFn: async ({ id, servant_id }) => {
      if (!SyncManager.isOnline()) {
        await SyncManager.enqueue({
          sheet: DB_SHEETS.visits,
          action: "delete",
          payload: { id },
          queryKeysToInvalidate: [
            QUERY_KEYS.visitsByServant(servant_id),
            QUERY_KEYS.visits,
          ],
        });
        return { success: true, data: true };
      }

      try {
        return await deleteSheet<boolean>(DB_SHEETS.visits, id);
      } catch (error) {
        console.warn("[useDeleteVisit] Network error, enqueuing offline delete:", error);
        await SyncManager.enqueue({
          sheet: DB_SHEETS.visits,
          action: "delete",
          payload: { id },
          queryKeysToInvalidate: [
            QUERY_KEYS.visitsByServant(servant_id),
            QUERY_KEYS.visits,
          ],
        });
        return { success: true, data: true };
      }
    },

    onError: (_err, variables, context) => {
      if (context?.previousVisits) {
        queryClient.setQueryData(
          QUERY_KEYS.visitsByServant(variables.servant_id),
          context.previousVisits
        );
      }
    },

    onSettled: (_data, _err, variables) => {
      if (SyncManager.isOnline()) {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.visitsByServant(variables.servant_id),
        });
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.visits });
      }
    },
  });
};
