import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchSheet, postSheet, deleteSheet } from '@/api/client';
import { DB_SHEETS } from '@/constants/api';
import { QUERY_KEYS } from '@/constants/query-keys';
import { VisitRecord, ApiResponse } from '@/types';
import { generateVisitId } from '@/utils/general';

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
    queryKey: QUERY_KEYS.visitsByServant(servantId || ''),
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

  return useMutation<ApiResponse<VisitRecord>, Error, VisitRecord>({
    mutationFn: async (visitData: VisitRecord) => {
      const record: VisitRecord = {
        ...visitData,
        id: visitData.id || generateVisitId(visitData.youth_id, visitData.type, visitData.date),
      };
      return postSheet<VisitRecord>(DB_SHEETS.visits, record);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.visitsByServant(variables.servant_id),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.visits });
    },
  });
};

export const useUpdateVisit = () => {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<VisitRecord>, Error, VisitRecord>({
    mutationFn: async (visitData: VisitRecord) => {
      return postSheet<VisitRecord>(DB_SHEETS.visits, visitData);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.visitsByServant(variables.servant_id),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.visits });
    },
  });
};

export const useDeleteVisit = () => {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<boolean>, Error, { id: string; servant_id: string | number }>({
    mutationFn: async ({ id }) => {
      return deleteSheet<boolean>(DB_SHEETS.visits, id);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.visitsByServant(variables.servant_id),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.visits });
    },
  });
};

