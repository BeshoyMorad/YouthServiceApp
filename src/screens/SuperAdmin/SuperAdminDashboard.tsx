import React, { useState } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { useDashboardStats } from "@/hooks/useDashboardStats";
import { useUsers } from "@/hooks/useUsers";
import { useAllWeeklyReports } from "@/hooks/useWeeklyReport";
import { useRedFlags } from "@/hooks/useRedFlags";
import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppBadge } from "@/components/AppBadge";
import { AppLoader } from "@/components/AppLoader";
import { COLORS } from "@/constants/colors";
import { APP_ROUTES } from "@/navigation/routes";
import { getISOWeekNumber } from "@/utils/date";
import { RedFlagYouth, UserRecord } from "@/types";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { OfflinePlaceholder } from "@/components/OfflinePlaceholder";
import { OfflineBanner } from "@/components/OfflineBanner";
import { Ionicons } from "@expo/vector-icons";

export const SuperAdminDashboard: React.FC = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { isOnline } = useNetworkStatus();
  const currentWeek = getISOWeekNumber(new Date());

  const [selectedFilter, setSelectedFilter] = useState<
    "all" | "pending" | "submitted"
  >("all");

  const {
    data: stats,
    isLoading: isStatsLoading,
    refetch: refetchStats,
    isRefetching: isRefetchingStats,
  } = useDashboardStats();

  const {
    data: allUsers,
    isLoading: isUsersLoading,
    refetch: refetchUsers,
  } = useUsers();

  const {
    data: allReports,
    isLoading: isReportsLoading,
    refetch: refetchReports,
  } = useAllWeeklyReports();

  const {
    data: redFlags,
    isLoading: isFlagsLoading,
    refetch: refetchFlags,
  } = useRedFlags();

  const isLoading =
    isStatsLoading || isUsersLoading || isReportsLoading || isFlagsLoading;

  const handleRefresh = async () => {
    await Promise.all([
      refetchStats(),
      refetchUsers(),
      refetchReports(),
      refetchFlags(),
    ]);
  };

  if (!isOnline && !stats) {
    return (
      <OfflinePlaceholder
        title="لوحة المراقب غير متوفرة دون اتصال"
        message="أنت غير متصل بالإنترنت ولم يتم تخزين بيانات لوحة المراقب العام مسبقاً على هذا الجهاز. يرجى الاتصال بالإنترنت والمحاولة مجدداً."
        onRetry={handleRefresh}
      />
    );
  }

  if (isLoading && !stats) {
    return <AppLoader fullScreen message="جاري تجهيز لوحة المراقب العام..." />;
  }

  // Filter servants
  const servantsList = (allUsers || []).filter((u) => u.role === "servant");

  // Check reports submitted this week (via week number or report ID format {servant_id}_Week{weekNum})
  const reportsThisWeek =
    allReports?.filter(
      (r) =>
        (r.id && r.id.endsWith(`_Week${currentWeek}`)) ||
        (r.week_start_date &&
          getISOWeekNumber(r.week_start_date) === currentWeek),
    ) || [];

  const submittedServantIds = new Set(
    reportsThisWeek.map((r) => String(r.servant_id)),
  );

  const submissionRate =
    servantsList.length > 0
      ? Math.round((submittedServantIds.size / servantsList.length) * 100)
      : 0;

  const filteredServants = servantsList.filter((s) => {
    const isSubmitted = submittedServantIds.has(String(s.id));
    if (selectedFilter === "submitted") return isSubmitted;
    if (selectedFilter === "pending") return !isSubmitted;
    return true;
  });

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
        <View style={styles.headerTextCol}>
          <AppText weight="bold" size={22} color={COLORS.textPrimary}>
            {user?.name}
          </AppText>
          <AppText size={13} color={COLORS.textSecondary}>
            نظام الرقابة الشاملة
          </AppText>
        </View>
      </View>

      {/* Global Alerts Banner */}
      {stats && stats.redFlagsCount > 0 ? (
        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.alertBanner}
          onPress={() => router.push(APP_ROUTES.superAdmin.redFlags as any)}
        >
          <View style={styles.alertIconWrapper}>
            <Ionicons name="warning" size={24} color={COLORS.danger} />
          </View>
          <View style={styles.alertTextWrapper}>
            <AppText weight="bold" size={15} color={COLORS.danger}>
              {stats.redFlagsCount} شباب بحاجة لرعاية ومتابعة عاجلة!
            </AppText>
            <AppText size={12} color={COLORS.textSecondary}>
              انقطاع 3 أسابيع أو أكثر عن الاجتماع والتناول
            </AppText>
          </View>
          <Ionicons name="chevron-back" size={20} color={COLORS.danger} />
        </TouchableOpacity>
      ) : null}

      {/* Global KPIs */}
      <AppText
        weight="bold"
        size={17}
        color={COLORS.textPrimary}
        style={styles.sectionTitle}
      >
        المؤشرات العامة للخدمة
      </AppText>

      <View style={styles.kpiGrid}>
        {/* Total Youth */}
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
            إجمالي الشباب
          </AppText>
        </AppCard>

        {/* Total Servants */}
        <AppCard style={styles.kpiCard}>
          <View
            style={[styles.kpiIcon, { backgroundColor: COLORS.accentLight }]}
          >
            <Ionicons name="person-add" size={22} color={COLORS.accent} />
          </View>
          <AppText
            weight="bold"
            size={24}
            color={COLORS.accent}
            style={styles.kpiValue}
          >
            {servantsList.length}
          </AppText>
          <AppText size={12} color={COLORS.textSecondary} align="center">
            إجمالي الخدام
          </AppText>
        </AppCard>

        {/* Liturgy Rate */}
        <AppCard style={styles.kpiCard}>
          <View
            style={[styles.kpiIcon, { backgroundColor: COLORS.successLight }]}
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
            نسبة حضور القداس
          </AppText>
        </AppCard>

        {/* Meeting Rate */}
        <AppCard style={styles.kpiCard}>
          <View style={[styles.kpiIcon, { backgroundColor: COLORS.infoLight }]}>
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
            نسبة حضور الاجتماع
          </AppText>
        </AppCard>
      </View>

      {/* Reports Submission Overview Card */}
      <AppCard style={styles.submissionCard}>
        <View style={styles.submissionHeader}>
          <View style={styles.submissionTitleCol}>
            <AppText weight="bold" size={16} color={COLORS.textPrimary}>
              التزام الخدام بالتقارير الأسبوعية
            </AppText>
            <AppText size={12} color={COLORS.textSecondary}>
              الأسبوع {currentWeek} • تم تسليم {submittedServantIds.size} من{" "}
              {servantsList.length}
            </AppText>
          </View>
          <AppBadge
            label={`%${submissionRate}`}
            variant={
              submissionRate >= 80
                ? "success"
                : submissionRate >= 50
                  ? "primary"
                  : "warning"
            }
          />
        </View>

        {/* Progress Bar */}
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${submissionRate}%`,
                backgroundColor:
                  submissionRate >= 80 ? COLORS.success : COLORS.primary,
              },
            ]}
          />
        </View>

        {/* Filter Chips */}
        <View style={styles.filterChipsRow}>
          <TouchableOpacity
            style={[styles.chip, selectedFilter === "all" && styles.chipActive]}
            onPress={() => setSelectedFilter("all")}
          >
            <AppText
              size={12}
              weight="semiBold"
              color={
                selectedFilter === "all"
                  ? COLORS.textLight
                  : COLORS.textSecondary
              }
            >
              الكل ({servantsList.length})
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.chip,
              selectedFilter === "submitted" && styles.chipActive,
            ]}
            onPress={() => setSelectedFilter("submitted")}
          >
            <AppText
              size={12}
              weight="semiBold"
              color={
                selectedFilter === "submitted"
                  ? COLORS.textLight
                  : COLORS.textSecondary
              }
            >
              تم التسليم ({submittedServantIds.size})
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.chip,
              selectedFilter === "pending" && styles.chipActive,
            ]}
            onPress={() => setSelectedFilter("pending")}
          >
            <AppText
              size={12}
              weight="semiBold"
              color={
                selectedFilter === "pending"
                  ? COLORS.textLight
                  : COLORS.textSecondary
              }
            >
              معلّق ({servantsList.length - submittedServantIds.size})
            </AppText>
          </TouchableOpacity>
        </View>

        {/* Servants List under filter */}
        <View style={styles.servantsList}>
          {filteredServants.map((servant: UserRecord) => {
            const isSubmitted = submittedServantIds.has(String(servant.id));
            return (
              <View key={String(servant.id)} style={styles.servantRow}>
                <View style={styles.servantInfo}>
                  <AppText weight="bold" size={14} color={COLORS.textPrimary}>
                    {servant.name}
                  </AppText>
                  <AppText size={12} color={COLORS.textSecondary}>
                    {servant.phone}
                  </AppText>
                </View>
                <AppBadge
                  label={isSubmitted ? "تم التسليم" : "لم يسلم"}
                  variant={isSubmitted ? "success" : "danger"}
                />
              </View>
            );
          })}
        </View>
      </AppCard>

      {/* Grade Distribution */}
      <AppCard style={styles.sectionCard}>
        <AppText
          weight="bold"
          size={16}
          color={COLORS.textPrimary}
          style={styles.sectionTitle}
        >
          التوزيع الأكاديمي للشباب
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
                      ? ((stats.gradeCounts.grade1 || 0) / stats.totalYouth) *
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
                      ? ((stats.gradeCounts.grade2 || 0) / stats.totalYouth) *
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
                      ? ((stats.gradeCounts.grade3 || 0) / stats.totalYouth) *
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

      {/* Global Red Flags Highlights */}
      <View style={styles.redFlagsHeaderRow}>
        <View style={styles.redFlagsTitleCol}>
          <AppText weight="bold" size={16} color={COLORS.textPrimary}>
            أبرز حالات الغياب عبر الخدمة كلها
          </AppText>
          <AppText size={12} color={COLORS.textSecondary}>
            متابعة شاملة للرعاية الرعوية
          </AppText>
        </View>

        {redFlags && redFlags.length > 0 && (
          <AppBadge label={`${redFlags.length}`} variant="danger" />
        )}
      </View>

      {redFlags && redFlags.length > 0
        ? redFlags.slice(0, 5).map((item: RedFlagYouth) => (
            <AppCard key={String(item.youth.id)} style={styles.redFlagCard}>
              <View style={styles.redFlagCardTop}>
                <View style={styles.redFlagInfo}>
                  <AppText weight="bold" size={15} color={COLORS.textPrimary}>
                    {item.youth.name}
                  </AppText>
                  <AppText size={12} color={COLORS.textSecondary}>
                    {item.youth.phone}
                  </AppText>
                </View>
                <AppBadge label={item.youth.grade} variant="primary" />
              </View>

              <View style={styles.reasonBox}>
                <Ionicons name="alert-circle" size={16} color={COLORS.danger} />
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
        : null}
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
  headerTextCol: {
    alignItems: "flex-end",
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
  sectionTitle: {
    textAlign: "right",
    marginBottom: 12,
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
  submissionCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  submissionHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  submissionTitleCol: {
    alignItems: "flex-end",
  },
  progressTrack: {
    height: 8,
    backgroundColor: COLORS.border,
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 14,
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  filterChipsRow: {
    flexDirection: "row-reverse",
    gap: 8,
    marginBottom: 12,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  servantsList: {
    gap: 8,
  },
  servantRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border + "50",
  },
  servantInfo: {
    alignItems: "flex-end",
  },
  sectionCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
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
    marginBottom: 10,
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
});
