import { useQuery } from "@tanstack/react-query";
import { fetchSheet } from "@/api/client";
import { DB_SHEETS } from "@/constants/api";
import { QUERY_KEYS } from "@/constants/query-keys";
import { YouthLog } from "@/types";
import { toISODateString, parseLocalDate } from "@/utils/date";

export const useAttendanceByDate = (date: string) => {
  const normalizedDate =
    typeof date === "string" && date.match(/^\d{4}-\d{2}-\d{2}$/)
      ? date
      : toISODateString(parseLocalDate(date || new Date()));

  return useQuery<YouthLog[], Error>({
    queryKey: QUERY_KEYS.youthLogsByDate(normalizedDate),
    queryFn: async () => {
      const allLogs = await fetchSheet<YouthLog>(DB_SHEETS.youthLogs);
      return allLogs
        .filter(
          (l) => toISODateString(parseLocalDate(l.date)) === normalizedDate,
        )
        .map((l) => ({
          ...l,
          date: normalizedDate,
        }));
    },
    enabled: !!normalizedDate,
  });
};
