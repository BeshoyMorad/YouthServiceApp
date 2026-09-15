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
