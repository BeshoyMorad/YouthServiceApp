export const API_CONFIG = {
  BASE_URL: process.env.EXPO_PUBLIC_GOOGLE_SCRIPT_URL,
  TIMEOUT_MS: 15000,
} as const;

export const DB_SHEETS = {
  users: "Users",
  youth: "Youth",
  youthLogs: "Youth_Logs",
  servantReports: "Servant_Reports",
  visits: "Visits",
} as const;

export type SheetName = (typeof DB_SHEETS)[keyof typeof DB_SHEETS];
