import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchSheet, upsertSheet } from "@/api/client";
import { DB_SHEETS } from "@/constants/api";
import { QUERY_KEYS } from "@/constants/query-keys";
import { YouthLog, ApiResponse } from "@/types";
import { generateLogId } from "@/utils/general";
import { toISODateString } from "@/utils/date";

export const useAttendanceByDate = (date: string) => {
  return useQuery<YouthLog[], Error>({
    queryKey: QUERY_KEYS.youthLogsByDate(date),
    queryFn: async () => {
      const allLogs = await fetchSheet<YouthLog>(DB_SHEETS.youthLogs);
      return allLogs.filter((l) => toISODateString(new Date(l.date)) === date);
    },
    enabled: !!date,
  });
};

export const useBatchUpsertAttendance = () => {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<YouthLog[]>, Error, YouthLog[]>({
    mutationFn: async (logs: YouthLog[]) => {
      // Ensure each log ID follows format {youth_id}_{YYYY-MM-DD}
      const formattedLogs: YouthLog[] = logs.map((log) => ({
        ...log,
        id: log.id || generateLogId(log.youth_id, log.date),
      }));

      return upsertSheet<YouthLog[]>(DB_SHEETS.youthLogs, formattedLogs);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.youthLogs });
      if (variables.length > 0 && variables[0].date) {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.youthLogsByDate(variables[0].date),
        });
      }
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboardStats });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.redFlags });
    },
  });
};
