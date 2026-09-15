import { YouthLog, ThirtyDayActivitySummary, VisitType } from "@/types";
import { isWithinLast30Days } from "./date";

/**
 * Generates an idempotent Log ID in format: {youth_id}_{YYYY-MM-DD}
 */
export const generateLogId = (
  youthId: string | number | undefined,
  date: string,
): string => {
  return `${youthId ?? ""}_${date}`;
};

/**
 * Generates an idempotent Weekly Report ID in format: {servant_id}_Week{ISO_Week_Number}
 */
export const generateReportId = (
  servantId: string | number | undefined,
  weekNum: number | string,
): string => {
  return `${servantId ?? ""}_Week${weekNum}`;
};

/**
 * Generates an idempotent Weekly Visit ID in format: {youth_id}_{visit_type}_{YYYY-MM-DD}
 */
export const generateVisitId = (
  youthId: string | number | undefined,
  type: VisitType,
  date: string,
): string => {
  return `${youthId ?? ""}_${type}_${date}`;
};

/**
 * Calculates 30-day activity summary from a youth's attendance logs
 */
export const calculate30DaySummary = (
  logs: YouthLog[] = [],
): ThirtyDayActivitySummary => {
  const recentLogs = logs.filter((l) => isWithinLast30Days(l.date));

  const totalLogs = recentLogs.length;
  let liturgyCount = 0;
  let meetingCount = 0;
  let communionCount = 0;
  let confessionCount = 0;
  const recentBehaviors: string[] = [];

  recentLogs.forEach((log) => {
    if (log.liturgy) liturgyCount++;
    if (log.meeting) meetingCount++;
    if (log.communion) communionCount++;
    if (log.confession) confessionCount++;
    if (log.behavior && log.behavior.trim() !== "") {
      recentBehaviors.push(log.behavior.trim());
    }
  });

  return {
    liturgyCount,
    meetingCount,
    communionCount,
    confessionCount,
    totalLogs,
    liturgyRate:
      totalLogs > 0 ? Math.round((liturgyCount / totalLogs) * 100) : 0,
    meetingRate:
      totalLogs > 0 ? Math.round((meetingCount / totalLogs) * 100) : 0,
    communionRate:
      totalLogs > 0 ? Math.round((communionCount / totalLogs) * 100) : 0,
    recentBehaviors,
  };
};

/**
 * Format Egyptian mobile phone for display e.g., 012 7331 1810
 */
export const formatPhoneNumber = (phone: string | undefined | null): string => {
  if (!phone) return "";
  const clean = phone.replace(/\D/g, "");
  if (clean.length === 11) {
    return `${clean.slice(0, 3)} ${clean.slice(3, 7)} ${clean.slice(7)}`;
  }
  return clean;
};

/**
 * Normalizes Arabic text for flexible search (handles alef forms, teh marbuta, etc.)
 */
export const normalizeArabic = (text: string): string => {
  if (!text) return "";
  return text
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
};
