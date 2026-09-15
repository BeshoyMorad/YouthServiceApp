/**
 * Expo Router Navigation Routes & Parameter Definitions
 */
export const APP_ROUTES = {
  auth: {
    login: "/(auth)/login" as const,
  },
  servant: {
    root: "/(servant)/my-group" as const,
    myGroup: "/(servant)/my-group" as const,
    profile: "/(servant)/profile" as const,
    addYouth: "/(servant)/add-youth" as const,
    youthProfile: (id: string | number) => `/(servant)/youth/${id}` as const,
  },
  admin: {
    root: "/(admin)/dashboard" as const,
    dashboard: "/(admin)/dashboard" as const,
    redFlags: "/(admin)/red-flags" as const,
    allYouth: "/(admin)/all-youth" as const,
    profile: "/(admin)/profile" as const,
  },
} as const;

export type AppRoutes = typeof APP_ROUTES;
