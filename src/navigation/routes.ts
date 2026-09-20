/**
 * Expo Router Navigation Routes & Parameter Definitions
 */
export const APP_ROUTES = {
  auth: {
    login: "/(auth)/login" as const,
  },
  servant: {
    root: "/(servant)/dashboard" as const,
    dashboard: "/(servant)/dashboard" as const,
    myGroup: "/(servant)/my-group" as const,
    attendanceLog: "/(servant)/attendance-log" as const,
    weeklyReport: "/(servant)/weekly-report" as const,
    profile: "/(servant)/profile" as const,
    addYouth: "/(servant)/add-youth" as const,
    youthProfile: (id: string | number) => `/(servant)/youth/${id}` as const,
    editYouth: (id: string | number) => `/(servant)/youth/${id}/edit` as const,
  },
  admin: {
    root: "/(admin)/dashboard" as const,
    dashboard: "/(admin)/dashboard" as const,
    myGroup: "/(admin)/my-group" as const,
    attendanceLog: "/(admin)/attendance-log" as const,
    weeklyReport: "/(admin)/weekly-report" as const,
    servantReports: "/(admin)/servant-reports" as const,
    redFlags: "/(admin)/red-flags" as const,
    allYouth: "/(admin)/all-youth" as const,
    profile: "/(admin)/profile" as const,
    youthProfile: (id: string | number) => `/(admin)/youth/${id}` as const,
    editYouth: (id: string | number) => `/(admin)/youth/${id}/edit` as const,
  },
  superAdmin: {
    root: "/(superAdmin)/dashboard" as const,
    dashboard: "/(superAdmin)/dashboard" as const,
    servants: "/(superAdmin)/servants" as const,
    allYouth: "/(superAdmin)/all-youth" as const,
    reports: "/(superAdmin)/reports" as const,
    redFlags: "/(superAdmin)/red-flags" as const,
    profile: "/(superAdmin)/profile" as const,
  },
} as const;

export type AppRoutes = typeof APP_ROUTES;
