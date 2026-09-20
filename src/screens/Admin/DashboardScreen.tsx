import React, { useState } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { useDashboardStats } from "@/hooks/useDashboardStats";
import { useAuth } from "@/context/AuthContext";
import { useMyGroup } from "@/hooks/useMyGroup";
import { useWeeklyReport, useAllWeeklyReports } from "@/hooks/useWeeklyReport";
import { useRedFlags } from "@/hooks/useRedFlags";
import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppLoader } from "@/components/AppLoader";
import { AppBadge } from "@/components/AppBadge";
import { BirthdaysWidget } from "@/components/BirthdaysWidget";
import { COLORS } from "@/constants/colors";
import { STRINGS } from "@/constants/strings";
import { APP_ROUTES } from "@/navigation/routes";
import { getISOWeekNumber } from "@/utils/date";
import { RedFlagYouth } from "@/types";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { OfflinePlaceholder } from "@/components/OfflinePlaceholder";
import { OfflineBanner } from "@/components/OfflineBanner";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

export const DashboardScreen: React.FC = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { isOnline } = useNetworkStatus();
  const currentWeek = getISOWeekNumber(new Date());

  // Mode: 'overview' (General Oversight) or 'my-service' (Personal Group & Reports)
  const [activeTab, setActiveTab] = useState<"overview" | "my-service">(
    "overview",
  );

  // Global service stats
  const {
    data: stats,
    isLoading: isStatsLoading,
    refetch: refetchStats,
    isRefetching: isRefetchingStats,
  } = useDashboardStats();

  // Admin's personal group data
  const {
    data: myYouth,
    isLoading: isMyGroupLoading,
    refetch: refetchMyGroup,
  } = useMyGroup(user?.id);

  // Admin's personal weekly report
  const {
    data: myWeeklyReport,
    isLoading: isMyReportLoading,
    refetch: refetchMyReport,
  } = useWeeklyReport(user?.id);

  // Admin's personal group red flags
  const {
    data: myGroupRedFlags,
    isLoading: isMyFlagsLoading,
    refetch: refetchMyFlags,
  } = useRedFlags(user?.id);

  // All servants' weekly reports for administrative tracking
  const {
    data: allReports,
    isLoading: isAllReportsLoading,
    refetch: refetchAllReports,
  } = useAllWeeklyReports();

  const isLoading =
    isStatsLoading ||
    isMyGroupLoading ||
    isMyReportLoading ||
    isMyFlagsLoading ||
    isAllReportsLoading;

  const handleRefresh = async () => {
    await Promise.all([
      refetchStats(),
      refetchMyGroup(),
      refetchMyReport(),
      refetchMyFlags(),
      refetchAllReports(),
    ]);
  };

  if (!isOnline && !stats) {
    return (
      <OfflinePlaceholder
        title="لوحة الإدارة غير متوفرة دون اتصال"
        message="أنت غير متصل بالإنترنت ولم يتم تخزين بيانات لوحة الإدارة مسبقاً على هذا الجهاز. يرجى الاتصال بالإنترنت والمحاولة مجدداً."
        onRetry={handleRefresh}
      />
    );
  }

  if (isLoading && !stats) {
    return <AppLoader fullScreen message="جاري إعداد تقرير الخدمة..." />;
  }

  // Calculate reports completion for current week (via week number or report ID format {servant_id}_Week{weekNum})
  const reportsThisWeek =
    allReports?.filter(
      (r) =>
        (r.id && r.id.endsWith(`_Week${currentWeek}`)) ||
        (r.week_start_date &&
          getISOWeekNumber(r.week_start_date) === currentWeek),
    ) || [];
  const submittedCount = reportsThisWeek.length;
  const totalServantsCount = stats?.totalServants || 0;

  const isMyReportSubmitted = !!myWeeklyReport;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      refreshControl={
        <RefreshControl
          refreshing={isRefetchingStats}
          onRefresh={handleRefresh}
          colors={[COLORS.primary]}
        />
      }
    >
      <OfflineBanner />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTitleCol}>
          <AppText weight="bold" size={22} color={COLORS.textPrimary}>
            {user?.name}
          </AppText>
          <AppText size={13} color={COLORS.textSecondary}>
            نظام الرقابة الشاملة
          </AppText>
        </View>
      </View>

      {/* Segmented Control / Tab Switcher */}
      <View style={styles.segmentedControl}>
        <TouchableOpacity
          style={[
            styles.segmentButton,
            activeTab === "overview" && styles.segmentButtonActive,
          ]}
          onPress={() => setActiveTab("overview")}
        >
          <Ionicons
            name="stats-chart"
            size={16}
            color={
              activeTab === "overview" ? COLORS.textLight : COLORS.textSecondary
            }
          />
          <AppText
            size={13}
            weight="bold"
            color={
              activeTab === "overview" ? COLORS.textLight : COLORS.textSecondary
            }
          >
            الإشراف العام
          </AppText>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.segmentButton,
            activeTab === "my-service" && styles.segmentButtonActive,
          ]}
          onPress={() => setActiveTab("my-service")}
        >
          <Ionicons
            name="person-circle-outline"
            size={16}
            color={
              activeTab === "my-service"
                ? COLORS.textLight
                : COLORS.textSecondary
            }
          />
          <AppText
            size={13}
            weight="bold"
            color={
              activeTab === "my-service"
                ? COLORS.textLight
                : COLORS.textSecondary
            }
          >
            خدمتي ومجموعتي
          </AppText>
        </TouchableOpacity>
      </View>

      {activeTab === "overview" ? (
        /* ================= OVERVIEW TAB ================= */
        <View>
          {/* Global Red Flags Alert Banner */}
          {stats && stats.redFlagsCount > 0 ? (
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.alertBanner}
              onPress={() => router.push(APP_ROUTES.admin.redFlags as any)}
            >
              <View style={styles.alertIconWrapper}>
                <Ionicons name="warning" size={24} color={COLORS.danger} />
              </View>
              <View style={styles.alertTextWrapper}>
                <AppText weight="bold" size={15} color={COLORS.danger}>
                  {stats.redFlagsCount} من الشباب بحاجة لافتقاد عاجل!
                </AppText>
                <AppText size={12} color={COLORS.textSecondary}>
                  انقطاع لأكثر من 3 أسابيع عبر كافة مجموعات الخدمة
                </AppText>
              </View>
              <Ionicons name="chevron-back" size={20} color={COLORS.danger} />
            </TouchableOpacity>
          ) : null}

          {/* Servants Weekly Report Submission Progress Card */}
          <AppCard style={styles.reportsTrackerCard}>
            <View style={styles.trackerHeader}>
              <View style={styles.trackerTitleCol}>
                <AppText weight="bold" size={15} color={COLORS.textPrimary}>
                  متابعة تسليم تقارير الخدام (الأسبوع {currentWeek})
                </AppText>
                <AppText size={12} color={COLORS.textSecondary}>
                  تم تسليم {submittedCount} من إجمالي {totalServantsCount} خادم
                </AppText>
              </View>
              <AppBadge
                label={`${submittedCount}/${totalServantsCount}`}
                variant={
                  submittedCount >= totalServantsCount ? "success" : "warning"
                }
              />
            </View>

            {/* Progress Bar */}
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${
                      totalServantsCount > 0
                        ? Math.min(
                            100,
                            Math.round(
                              (submittedCount / totalServantsCount) * 100,
                            ),
                          )
                        : 0
                    }%`,
                    backgroundColor:
                      submittedCount >= totalServantsCount
                        ? COLORS.success
                        : COLORS.primary,
                  },
                ]}
              />
            </View>

            <TouchableOpacity
              style={{
                flexDirection: "row-reverse",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                marginTop: 12,
                paddingTop: 10,
                borderTopWidth: 1,
                borderTopColor: COLORS.border,
              }}
              onPress={() => router.push(APP_ROUTES.admin.servantReports as any)}
            >
              <AppText size={13} weight="bold" color={COLORS.primary}>
                استعراض تقارير كل الخدام
              </AppText>
              <Ionicons name="chevron-back" size={16} color={COLORS.primary} />
            </TouchableOpacity>
          </AppCard>

          {/* KPI Cards Grid */}
          <View style={styles.kpiGrid}>
            <AppCard style={styles.kpiCard}>
              <View
                style={[
                  styles.kpiIcon,
                  { backgroundColor: COLORS.primaryBackground },
                ]}
              >
                <Ionicons name="people" size={22} color={COLORS.primary} />
              </View>
              <AppText
                weight="bold"
                size={24}
                color={COLORS.primary}
                style={styles.kpiValue}
              >
                {stats?.totalYouth || 0}
              </AppText>
              <AppText size={12} color={COLORS.textSecondary} align="center">
                {STRINGS.totalYouth}
              </AppText>
            </AppCard>

            <AppCard style={styles.kpiCard}>
              <View
                style={[
                  styles.kpiIcon,
                  { backgroundColor: COLORS.accentLight },
                ]}
              >
                <Ionicons name="person-add" size={22} color={COLORS.accent} />
              </View>
              <AppText
                weight="bold"
                size={24}
                color={COLORS.accent}
                style={styles.kpiValue}
              >
                {stats?.totalServants || 0}
              </AppText>
              <AppText size={12} color={COLORS.textSecondary} align="center">
                {STRINGS.totalServants}
              </AppText>
            </AppCard>

            <AppCard style={styles.kpiCard}>
              <View
                style={[
                  styles.kpiIcon,
                  { backgroundColor: COLORS.successLight },
                ]}
              >
                <Ionicons name="sunny" size={22} color={COLORS.success} />
              </View>
              <AppText
                weight="bold"
                size={24}
                color={COLORS.success}
                style={styles.kpiValue}
              >
                %{stats?.averageLiturgyAttendance || 0}
              </AppText>
              <AppText size={12} color={COLORS.textSecondary} align="center">
                {STRINGS.avgLiturgyAttendance}
              </AppText>
            </AppCard>

            <AppCard style={styles.kpiCard}>
              <View
                style={[styles.kpiIcon, { backgroundColor: COLORS.infoLight }]}
              >
                <Ionicons name="flame" size={22} color={COLORS.info} />
              </View>
              <AppText
                weight="bold"
                size={24}
                color={COLORS.info}
                style={styles.kpiValue}
              >
                %{stats?.averageMeetingAttendance || 0}
              </AppText>
              <AppText size={12} color={COLORS.textSecondary} align="center">
                {STRINGS.avgMeetingAttendance}
              </AppText>
            </AppCard>
          </View>

          {/* Grade Breakdown Card */}
          <AppCard style={styles.sectionCard}>
            <AppText
              weight="bold"
              size={16}
              color={COLORS.textPrimary}
              style={styles.sectionTitle}
            >
              توزيع الشباب حسب المرحلة الدراسية
            </AppText>

            <View style={styles.gradeBarRow}>
              <View style={styles.gradeLabelCol}>
                <AppText weight="semiBold" size={13} color={COLORS.textPrimary}>
                  أولى ثانوي
                </AppText>
                <AppText size={12} color={COLORS.textMuted}>
                  {stats?.gradeCounts.grade1 || 0} شاب
                </AppText>
              </View>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${
                        stats?.totalYouth
                          ? ((stats.gradeCounts.grade1 || 0) /
                              stats.totalYouth) *
                            100
                          : 0
                      }%`,
                      backgroundColor: COLORS.primary,
                    },
                  ]}
                />
              </View>
            </View>

            <View style={styles.gradeBarRow}>
              <View style={styles.gradeLabelCol}>
                <AppText weight="semiBold" size={13} color={COLORS.textPrimary}>
                  تانية ثانوي
                </AppText>
                <AppText size={12} color={COLORS.textMuted}>
                  {stats?.gradeCounts.grade2 || 0} شاب
                </AppText>
              </View>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${
                        stats?.totalYouth
                          ? ((stats.gradeCounts.grade2 || 0) /
                              stats.totalYouth) *
                            100
                          : 0
                      }%`,
                      backgroundColor: COLORS.accent,
                    },
                  ]}
                />
              </View>
            </View>

            <View style={styles.gradeBarRow}>
              <View style={styles.gradeLabelCol}>
                <AppText weight="semiBold" size={13} color={COLORS.textPrimary}>
                  تالتة ثانوي
                </AppText>
                <AppText size={12} color={COLORS.textMuted}>
                  {stats?.gradeCounts.grade3 || 0} شاب
                </AppText>
              </View>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${
                        stats?.totalYouth
                          ? ((stats.gradeCounts.grade3 || 0) /
                              stats.totalYouth) *
                            100
                          : 0
                      }%`,
                      backgroundColor: COLORS.success,
                    },
                  ]}
                />
              </View>
            </View>
          </AppCard>

          {/* Birthdays Widget (Service-wide for Admin) */}
          <BirthdaysWidget mode="admin" />
        </View>
      ) : (
        /* ================= MY SERVICE TAB (HYBRID) ================= */
        <View>
          {/* Admin's Personal Report Status Banner */}
          <AppCard style={styles.reportBanner}>
            <View style={styles.reportBannerContent}>
              <View
                style={[
                  styles.reportStatusIcon,
                  {
                    backgroundColor: isMyReportSubmitted
                      ? COLORS.successLight
                      : COLORS.warningLight,
                  },
                ]}
              >
                <Ionicons
                  name={
                    isMyReportSubmitted ? "checkmark-circle" : "alert-circle"
                  }
                  size={24}
                  color={isMyReportSubmitted ? COLORS.success : COLORS.warning}
                />
              </View>
              <View style={styles.reportStatusTextCol}>
                <AppText weight="bold" size={15} color={COLORS.textPrimary}>
                  {isMyReportSubmitted
                    ? "تم تسليم تقريرك الأسبوعي"
                    : "تقريرك الأسبوعي كخادم لم يتم تسليمه بعد"}
                </AppText>
                <AppText size={12} color={COLORS.textSecondary}>
                  {isMyReportSubmitted
                    ? "أمين الخدمة قدوة في تسليم التقرير الأسبوعي"
                    : "بصفتك خادم مجموعة، يرجى تقديم تقريرك الأسبوعي كالمعتاد"}
                </AppText>
              </View>
            </View>
            <TouchableOpacity
              style={[
                styles.reportActionButton,
                {
                  backgroundColor: isMyReportSubmitted
                    ? COLORS.primaryBackground
                    : COLORS.primary,
                },
              ]}
              onPress={() => router.push(APP_ROUTES.admin.weeklyReport as any)}
            >
              <AppText
                size={13}
                weight="bold"
                color={isMyReportSubmitted ? COLORS.primary : COLORS.textLight}
              >
                {isMyReportSubmitted
                  ? "عرض / تعديل تقريري"
                  : "تقديم التقرير الآن"}
              </AppText>
            </TouchableOpacity>
          </AppCard>

          {/* Quick Actions For Admin's Group */}
          <View style={styles.quickActionsGrid}>
            <TouchableOpacity
              style={styles.actionTile}
              onPress={() => router.push(APP_ROUTES.admin.myGroup as any)}
            >
              <Ionicons
                name="people-outline"
                size={22}
                color={COLORS.primary}
              />
              <AppText size={13} weight="bold" color={COLORS.primary}>
                مجموعتي ({myYouth?.length || 0})
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionTile}
              onPress={() => router.push(APP_ROUTES.admin.attendanceLog as any)}
            >
              <Ionicons
                name="checkbox-outline"
                size={22}
                color={COLORS.accent}
              />
              <AppText size={13} weight="bold" color={COLORS.accent}>
                تسجيل الحضور
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionTile}
              onPress={() => router.push(APP_ROUTES.admin.weeklyReport as any)}
            >
              <Ionicons
                name="document-text-outline"
                size={22}
                color={COLORS.success}
              />
              <AppText size={13} weight="bold" color={COLORS.success}>
                تقريري الأسبوعي
              </AppText>
            </TouchableOpacity>
          </View>

          {/* Admin's Group-Specific Red Flags */}
          <View style={styles.redFlagsHeaderRow}>
            <View style={styles.redFlagsTitleCol}>
              <AppText weight="bold" size={16} color={COLORS.textPrimary}>
                حالات الغياب في مجموعتي الشخصية
              </AppText>
              <AppText size={12} color={COLORS.textSecondary}>
                الشباب المسندين إليك المنقطعين 3 أسابيع فأكثر
              </AppText>
            </View>

            {myGroupRedFlags && myGroupRedFlags.length > 0 && (
              <AppBadge label={`${myGroupRedFlags.length}`} variant="danger" />
            )}
          </View>

          {myGroupRedFlags && myGroupRedFlags.length > 0 ? (
            myGroupRedFlags.map((item: RedFlagYouth) => (
              <AppCard key={String(item.youth.id)} style={styles.redFlagCard}>
                <View style={styles.redFlagCardTop}>
                  <View style={styles.redFlagInfo}>
                    <AppText weight="bold" size={16} color={COLORS.textPrimary}>
                      {item.youth.name}
                    </AppText>
                    <AppText size={12} color={COLORS.textSecondary}>
                      {item.youth.phone || "بدون هاتف"}
                    </AppText>
                  </View>
                  <AppBadge
                    label={item.youth.grade || "ثانوي"}
                    variant="primary"
                  />
                </View>

                <View style={styles.reasonBox}>
                  <Ionicons
                    name="alert-circle"
                    size={16}
                    color={COLORS.danger}
                  />
                  <AppText
                    size={12}
                    color={COLORS.danger}
                    weight="semiBold"
                    style={styles.reasonText}
                  >
                    {item.flagReason}
                  </AppText>
                </View>
              </AppCard>
            ))
          ) : (
            <AppCard style={styles.emptyCard}>
              <Ionicons
                name="checkmark-circle-outline"
                size={40}
                color={COLORS.success}
              />
              <AppText
                size={14}
                weight="bold"
                color={COLORS.success}
                style={styles.emptyTitle}
              >
                لا توجد حالات غياب في مجموعتك الشخصية!
              </AppText>
              <AppText size={12} color={COLORS.textSecondary} align="center">
                جميع أبنائك في مجموعتك منتظمون في الحضور والتناول.
              </AppText>
            </AppCard>
          )}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  headerTitleCol: {
    alignItems: "flex-end",
  },
  segmentedControl: {
    flexDirection: "row-reverse",
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segmentButton: {
    flex: 1,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  segmentButtonActive: {
    backgroundColor: COLORS.primary,
  },
  alertBanner: {
    flexDirection: "row-reverse",
    alignItems: "center",
    backgroundColor: COLORS.dangerLight,
    padding: 14,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.danger + "30",
    gap: 12,
  },
  alertIconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.card,
    justifyContent: "center",
    alignItems: "center",
  },
  alertTextWrapper: {
    flex: 1,
    alignItems: "flex-end",
  },
  reportsTrackerCard: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  trackerHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  trackerTitleCol: {
    alignItems: "flex-end",
  },
  progressTrack: {
    height: 8,
    backgroundColor: COLORS.border,
    borderRadius: 4,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  kpiGrid: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 16,
  },
  kpiCard: {
    width: "48%",
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 16,
  },
  kpiIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  kpiValue: {
    marginBottom: 2,
  },
  sectionCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    textAlign: "right",
    marginBottom: 12,
  },
  gradeBarRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    marginBottom: 12,
    gap: 12,
  },
  gradeLabelCol: {
    width: 80,
    alignItems: "flex-end",
  },
  barTrack: {
    flex: 1,
    height: 10,
    backgroundColor: COLORS.border,
    borderRadius: 5,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: 5,
  },
  reportBanner: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  reportBannerContent: {
    flexDirection: "row-reverse",
    alignItems: "center",
    marginBottom: 12,
  },
  reportStatusIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 12,
  },
  reportStatusTextCol: {
    flex: 1,
    alignItems: "flex-end",
  },
  reportActionButton: {
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  quickActionsGrid: {
    flexDirection: "row-reverse",
    gap: 10,
    marginBottom: 20,
  },
  actionTile: {
    flex: 1,
    backgroundColor: COLORS.card,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  redFlagsHeaderRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  redFlagsTitleCol: {
    alignItems: "flex-end",
  },
  redFlagCard: {
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  redFlagCardTop: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  redFlagInfo: {
    alignItems: "flex-end",
  },
  reasonBox: {
    flexDirection: "row-reverse",
    alignItems: "center",
    backgroundColor: COLORS.dangerLight + "25",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
    marginBottom: 12,
  },
  reasonText: {
    flex: 1,
    textAlign: "right",
  },
  cardActionsRow: {
    flexDirection: "row-reverse",
    gap: 10,
  },
  contactButton: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  callButton: {
    backgroundColor: COLORS.primary,
  },
  whatsappButton: {
    backgroundColor: "#25D366",
  },
  emptyCard: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 24,
    borderRadius: 16,
  },
  emptyTitle: {
    marginTop: 8,
    marginBottom: 4,
  },
});
