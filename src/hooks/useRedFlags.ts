import { useQuery } from '@tanstack/react-query';
import { fetchSheet } from '@/api/client';
import { DB_SHEETS } from '@/constants/api';
import { QUERY_KEYS } from '@/constants/query-keys';
import { YouthRecord, YouthLog, RedFlagYouth } from '@/types';
import { getWeeksPassed } from '@/utils/date';

export const useRedFlags = (servantId?: string | number) => {
  return useQuery<RedFlagYouth[], Error>({
    queryKey: QUERY_KEYS.redFlagsByServant(servantId),
    queryFn: async () => {
      const [allYouth, allLogs] = await Promise.all([
        fetchSheet<YouthRecord>(DB_SHEETS.youth),
        fetchSheet<YouthLog>(DB_SHEETS.youthLogs),
      ]);

      const targetYouth = servantId
        ? allYouth.filter((y) => String(y.servant_id) === String(servantId))
        : allYouth;

      const redFlags: RedFlagYouth[] = [];

      for (const youth of targetYouth) {
        const logsForYouth = allLogs
          .filter((l) => String(l.youth_id) === String(youth.id))
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        // Find last attended meeting
        const lastMeetingLog = logsForYouth.find((l) => Boolean(l.meeting));
        const lastCommunionLog = logsForYouth.find((l) => Boolean(l.communion));

        const weeksMissedMeeting = lastMeetingLog ? getWeeksPassed(lastMeetingLog.date) : 4;
        const weeksMissedCommunion = lastCommunionLog ? getWeeksPassed(lastCommunionLog.date) : 4;

        const isMeetingFlag = weeksMissedMeeting >= 3;
        const isCommunionFlag = weeksMissedCommunion >= 3;

        if (isMeetingFlag || isCommunionFlag) {
          const reasons: string[] = [];
          if (isMeetingFlag) {
            reasons.push(
              lastMeetingLog
                ? `غياب عن الاجتماع منذ ${weeksMissedMeeting} أسابيع`
                : 'لم يحضر الاجتماع منذ فترة طويلة'
            );
          }
          if (isCommunionFlag) {
            reasons.push(
              lastCommunionLog
                ? `انقطاع عن التناول منذ ${weeksMissedCommunion} أسابيع`
                : 'لم يتناول منذ فترة طويلة'
            );
          }

          redFlags.push({
            youth,
            missedMeetingsCount: weeksMissedMeeting,
            missedCommunionCount: weeksMissedCommunion,
            lastAttendedMeetingDate: lastMeetingLog?.date || null,
            lastCommunionDate: lastCommunionLog?.date || null,
            flagReason: reasons.join(' • '),
          });
        }
      }

      // Sort by urgency (highest missed weeks first)
      return redFlags.sort(
        (a, b) =>
          Math.max(b.missedMeetingsCount, b.missedCommunionCount) -
          Math.max(a.missedMeetingsCount, a.missedCommunionCount)
      );
    },
  });
};
