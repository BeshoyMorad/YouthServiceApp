import { useQuery } from "@tanstack/react-query";
import { fetchSheet } from "@/api/client";
import { DB_SHEETS } from "@/constants/api";
import { QUERY_KEYS } from "@/constants/query-keys";
import { YouthRecord, YouthLog, UserRecord, ServiceStats } from "@/types";
import { getWeeksPassed } from "@/utils/date";

export interface ExtendedServiceStats extends ServiceStats {
  gradeCounts: {
    grade1: number;
    grade2: number;
    grade3: number;
  };
  totalLogsCount: number;
}

export const useDashboardStats = (servantId?: string | number) => {
  return useQuery<ExtendedServiceStats, Error>({
    queryKey: QUERY_KEYS.dashboardStatsByServant(servantId),
    queryFn: async () => {
      const [users, allYouthList, allLogs] = await Promise.all([
        fetchSheet<UserRecord>(DB_SHEETS.users),
        fetchSheet<YouthRecord>(DB_SHEETS.youth),
        fetchSheet<YouthLog>(DB_SHEETS.youthLogs),
      ]);

      const youthList = servantId
        ? allYouthList.filter((y) => String(y.servant_id) === String(servantId))
        : allYouthList;

      const targetYouthIds = new Set(youthList.map((y) => String(y.id)));

      const logs = servantId
        ? allLogs.filter((l) => targetYouthIds.has(String(l.youth_id)))
        : allLogs;

      const totalYouth = youthList.length;
      const totalServants = users.filter((u) => u.role === "servant").length;

      let meetingAttended = 0;
      let liturgyAttended = 0;

      logs.forEach((log) => {
        if (log.meeting) meetingAttended += 1;
        if (log.liturgy) liturgyAttended += 1;
      });

      const totalLogs = logs.length;
      const averageMeetingAttendance =
        totalLogs > 0 ? Math.round((meetingAttended / totalLogs) * 100) : 0;
      const averageLiturgyAttendance =
        totalLogs > 0 ? Math.round((liturgyAttended / totalLogs) * 100) : 0;

      // Count red flags
      let redFlagsCount = 0;
      for (const youth of youthList) {
        const youthLogs = logs
          .filter((l) => String(l.youth_id) === String(youth.id))
          .sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
          );

        const lastMeeting = youthLogs.find((l) => Boolean(l.meeting));
        const lastCommunion = youthLogs.find((l) => Boolean(l.communion));

        const missedM = lastMeeting ? getWeeksPassed(lastMeeting.date) : 4;
        const missedC = lastCommunion ? getWeeksPassed(lastCommunion.date) : 4;

        if (missedM >= 3 || missedC >= 3) {
          redFlagsCount++;
        }
      }

      // Grade breakdown
      const gradeCounts = {
        grade1: youthList.filter((y) => y.grade === "أولى ثانوي").length,
        grade2: youthList.filter((y) => y.grade === "تانية ثانوي").length,
        grade3: youthList.filter((y) => y.grade === "تالتة ثانوي").length,
      };

      return {
        totalYouth,
        totalServants,
        averageMeetingAttendance,
        averageLiturgyAttendance,
        redFlagsCount,
        gradeCounts,
        totalLogsCount: totalLogs,
      };
    },
  });
};
