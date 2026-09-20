import { useQuery } from '@tanstack/react-query';
import { fetchSheet } from '@/api/client';
import { DB_SHEETS } from '@/constants/api';
import { QUERY_KEYS } from '@/constants/query-keys';
import { YouthRecord } from '@/types';

export const useYouthList = () => {
  return useQuery<YouthRecord[], Error>({
    queryKey: QUERY_KEYS.youthList,
    queryFn: () => fetchSheet<YouthRecord>(DB_SHEETS.youth),
  });
};

export const useYouthById = (id: string | number | undefined) => {
  return useQuery<YouthRecord | null, Error>({
    queryKey: QUERY_KEYS.youthById(id || ''),
    queryFn: async () => {
      if (!id) return null;
      const list = await fetchSheet<YouthRecord>(DB_SHEETS.youth);
      return list.find((y) => String(y.id) === String(id)) || null;
    },
    enabled: !!id,
  });
};

