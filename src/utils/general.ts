import * as Crypto from "expo-crypto";
import { YouthLog, ThirtyDayActivitySummary } from "@/types";
import { isWithinLast30Days, toISODateString, parseLocalDate } from "./date";

/**
 * Generates an idempotent Log ID in format: {youth_id}_{YYYY-MM-DD}
 * Ensures concurrent offline edits to the exact same log overwrite rather than duplicate.
 */
export const generateLogId = (
  youthId: string | number | undefined,
  dateInput: string | Date = new Date(),
): string => {
  const d =
    typeof dateInput === "string" && dateInput.match(/^\d{4}-\d{2}-\d{2}$/)
      ? dateInput
      : toISODateString(parseLocalDate(dateInput));
  return `${youthId ?? ""}_${d}`;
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
 * Generates a unique client-side UUID for each visit saved offline or online.
 * Guarantees every offline visit is preserved independently upon sync.
 */
export const generateVisitId = (): string => {
  try {
    return Crypto.randomUUID();
  } catch {
    return `visit_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }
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
