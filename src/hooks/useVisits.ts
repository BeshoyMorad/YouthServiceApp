import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchSheet, postSheet } from '@/api/client';
import { DB_SHEETS } from '@/constants/api';
import { QUERY_KEYS } from '@/constants/query-keys';
import { VisitRecord, ApiResponse } from '@/types';
import { generateVisitId } from '@/utils/general';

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
