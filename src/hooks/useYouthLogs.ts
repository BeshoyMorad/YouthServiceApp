import { useQuery } from '@tanstack/react-query';
import { fetchSheet } from '@/api/client';
import { DB_SHEETS } from '@/constants/api';
import { QUERY_KEYS } from '@/constants/query-keys';
import { YouthLog } from '@/types';

export const useYouthLogs = (youthId?: string | number) => {
  return useQuery<YouthLog[], Error>({
    queryKey: youthId ? QUERY_KEYS.youthLogsById(youthId) : QUERY_KEYS.youthLogs,
    queryFn: async () => {
      const allLogs = await fetchSheet<YouthLog>(DB_SHEETS.youthLogs);
      if (!youthId) {
        return allLogs;
      }
      return allLogs
        .filter((l) => String(l.youth_id) === String(youthId))
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    },
  });
};
