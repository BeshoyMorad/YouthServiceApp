import { useMutation, useQueryClient } from '@tanstack/react-query';
import { postSheet } from '@/api/client';
import { DB_SHEETS } from '@/constants/api';
import { QUERY_KEYS } from '@/constants/query-keys';
import { YouthRecord, ApiResponse } from '@/types';

export const useAddYouth = () => {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<YouthRecord>, Error, YouthRecord>({
    mutationFn: async (youthData: YouthRecord) => {
      // Ensure id exists (e.g. timestamp if new)
      const recordToSave: YouthRecord = {
        ...youthData,
        id: youthData.id || `youth_${Date.now()}`,
      };
      return postSheet<YouthRecord>(DB_SHEETS.youth, recordToSave);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.youthList });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.youthByServant(variables.servant_id),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboardStats });
    },
  });
};
