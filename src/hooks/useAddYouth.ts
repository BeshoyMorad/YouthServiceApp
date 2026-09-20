import { useMutation, useQueryClient } from '@tanstack/react-query';
import { postSheet, deleteSheet } from '@/api/client';
import { DB_SHEETS } from '@/constants/api';
import { QUERY_KEYS } from '@/constants/query-keys';
import { YouthRecord, ApiResponse } from '@/types';

export type NewYouthInput = Omit<YouthRecord, 'id'> & { id?: string | number };

export const useAddYouth = () => {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<YouthRecord>, Error, NewYouthInput>({
    mutationFn: async (youthData: NewYouthInput) => {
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

export const useUpdateYouth = () => {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<YouthRecord>, Error, YouthRecord>({
    mutationFn: async (youthData: YouthRecord) => {
      return postSheet<YouthRecord>(DB_SHEETS.youth, youthData);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.youthList });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.youthById(variables.id),
      });
      if (variables.servant_id) {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.youthByServant(variables.servant_id),
        });
      }
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboardStats });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.redFlags });
    },
  });
};

export const useDeleteYouth = () => {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<boolean>, Error, { id: string | number; servant_id?: string | number }>({
    mutationFn: async ({ id }) => {
      return deleteSheet<boolean>(DB_SHEETS.youth, id);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.youthList });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.youthById(variables.id),
      });
      if (variables.servant_id) {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.youthByServant(variables.servant_id),
        });
      }
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboardStats });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.redFlags });
    },
  });
};

