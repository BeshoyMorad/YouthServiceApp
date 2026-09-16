import { useQuery } from '@tanstack/react-query';
import { fetchSheet } from '@/api/client';
import { DB_SHEETS } from '@/constants/api';
import { QUERY_KEYS } from '@/constants/query-keys';
import { UserRecord } from '@/types';

export const useUsers = () => {
  return useQuery<UserRecord[], Error>({
    queryKey: QUERY_KEYS.users,
    queryFn: () => fetchSheet<UserRecord>(DB_SHEETS.users),
  });
};
