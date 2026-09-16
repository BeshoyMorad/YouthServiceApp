export const QUERY_KEYS = {
  users: ['users'] as const,
  userByPhone: (phone: string) => ['users', phone] as const,
  youthList: ['youth'] as const,
  youthByServant: (servantId: string | number) => ['youth', 'servant', String(servantId)] as const,
  youthById: (id: string | number) => ['youth', 'detail', String(id)] as const,
  youthLogs: ['youth_logs'] as const,
  youthLogsById: (youthId: string | number) => ['youth_logs', 'youth', String(youthId)] as const,
  youthLogsByDate: (date: string) => ['youth_logs', 'date', date] as const,
  servantReports: ['servant_reports'] as const,
  weeklyReport: (servantId: string | number, weekNum: number | string) =>
    ['servant_reports', String(servantId), String(weekNum)] as const,
  visits: ['visits'] as const,
  visitsByServant: (servantId: string | number) => ['visits', 'servant', String(servantId)] as const,
  dashboardStats: ['dashboard_stats'] as const,
  dashboardStatsByServant: (servantId?: string | number) =>
    servantId ? (['dashboard_stats', 'servant', String(servantId)] as const) : (['dashboard_stats', 'global'] as const),
  redFlags: ['red_flags'] as const,
  redFlagsByServant: (servantId?: string | number) =>
    servantId ? (['red_flags', 'servant', String(servantId)] as const) : (['red_flags', 'global'] as const),
} as const;
