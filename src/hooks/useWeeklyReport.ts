import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchSheet, postSheet } from "@/api/client";
import { DB_SHEETS } from "@/constants/api";
import { QUERY_KEYS } from "@/constants/query-keys";
import { ServantReport, ApiResponse } from "@/types";
import { getISOWeekNumber } from "@/utils/date";
import { generateReportId } from "@/utils/general";

export const useAllWeeklyReports = () => {
  return useQuery<ServantReport[], Error>({
    queryKey: QUERY_KEYS.servantReports,
    queryFn: async () => {
      return fetchSheet<ServantReport>(DB_SHEETS.servantReports);
    },
  });
};

export const useWeeklyReport = (
  servantId: string | number | undefined,
  date: string | Date = new Date(),
) => {
  const weekNum = getISOWeekNumber(date);
  const expectedId = servantId ? generateReportId(servantId, weekNum) : "";

  return useQuery<ServantReport | null, Error>({
    queryKey: QUERY_KEYS.weeklyReport(servantId || "", weekNum),
    queryFn: async () => {
      if (!servantId) return null;
      const allReports = await fetchSheet<ServantReport>(
        DB_SHEETS.servantReports,
      );
      const report = allReports.find((r) => String(r.id) === expectedId);
      return report || null;
    },
    enabled: !!servantId,
  });
};

export const useUpsertWeeklyReport = () => {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<ServantReport>, Error, ServantReport>({
    mutationFn: async (reportData: ServantReport) => {
      // Ensure id follows {servant_id}_Week{ISO_Week_Number}
      const weekNum = getISOWeekNumber(reportData.week_start_date);
      const record: ServantReport = {
        ...reportData,
        id: reportData.id || generateReportId(reportData.servant_id, weekNum),
      };
      return postSheet<ServantReport>(DB_SHEETS.servantReports, record);
    },
    onSuccess: (_, variables) => {
      const weekNum = getISOWeekNumber(variables.week_start_date);
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.weeklyReport(variables.servant_id, weekNum),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.servantReports });
    },
  });
};
