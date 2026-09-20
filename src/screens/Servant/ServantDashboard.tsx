import React from "react";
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
import { useRedFlags } from "@/hooks/useRedFlags";
import { useWeeklyReport } from "@/hooks/useWeeklyReport";
import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppBadge } from "@/components/AppBadge";
import { AppLoader } from "@/components/AppLoader";
import { BirthdaysWidget } from "@/components/BirthdaysWidget";
import { COLORS } from "@/constants/colors";
import { APP_ROUTES } from "@/navigation/routes";
import { getISOWeekNumber } from "@/utils/date";
import { makePhoneCall, openWhatsApp } from "@/utils/communication";
import { RedFlagYouth } from "@/types";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { OfflinePlaceholder } from "@/components/OfflinePlaceholder";
import { OfflineBanner } from "@/components/OfflineBanner";
import { Ionicons } from "@expo/vector-icons";

export const ServantDashboard: React.FC = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { isOnline } = useNetworkStatus();
  const currentWeek = getISOWeekNumber(new Date());

  const {
    data: stats,
    isLoading: isStatsLoading,
    refetch: refetchStats,
    isRefetching: isRefetchingStats,
  } = useDashboardStats(user?.id);

  const {
    data: redFlags,
    isLoading: isRedFlagsLoading,
    refetch: refetchRedFlags,
  } = useRedFlags(user?.id);

  const { data: weeklyReport, isLoading: isReportLoading } = useWeeklyReport(
    user?.id,
  );

  const isLoading = isStatsLoading || isRedFlagsLoading || isReportLoading;
  const isRefreshing = isRefetchingStats;

  const handleRefresh = async () => {
    await Promise.all([refetchStats(), refetchRedFlags()]);
  };

  const handleWhatsApp = (phoneNumber?: string) =>
    openWhatsApp(
      phoneNumber,
      "ايه الاخبار يا صاحبي وحشتنا في الكنيسة والاجتماع، بنطمن عليك!",
    );

  if (!isOnline && !stats) {
    return (
      <OfflinePlaceholder
        title="لوحة المتابعة غير متوفرة دون اتصال"
        message="أنت غير متصل بالإنترنت ولم يتم تخزين بيانات المتابعة مسبقاً على هذا الجهاز. يرجى الاتصال بالإنترنت والمحاولة مجدداً."
        onRetry={handleRefresh}
      />
    );
  }

  if (isLoading && !stats) {
    return <AppLoader fullScreen message="جاري تجهيز لوحة المتابعة..." />;
  }

  const isReportSubmitted = !!weeklyReport;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          colors={[COLORS.primary]}
        />
      }
    >
      <OfflineBanner />

      {/* Header Greeting */}
      <View style={styles.header}>
        <View style={styles.headerTextCol}>
          <AppText weight="bold" size={22} color={COLORS.textPrimary}>
            {user?.name}
          </AppText>
          <AppText size={13} color={COLORS.textSecondary}>
            متابعة مجموعتي • الأسبوع {currentWeek}
          </AppText>
        </View>
      </View>

      {/* Weekly Report Status Banner */}
      <AppCard style={styles.reportBanner}>
        <View style={styles.reportBannerContent}>
          <View
            style={[
              styles.reportStatusIcon,
              {
                backgroundColor: isReportSubmitted
                  ? COLORS.successLight
                  : COLORS.warningLight,
              },
            ]}
          >
            <Ionicons
              name={isReportSubmitted ? "checkmark-circle" : "alert-circle"}
              size={24}
              color={isReportSubmitted ? COLORS.success : COLORS.warning}
            />
          </View>
          <View style={styles.reportStatusTextCol}>
            <AppText weight="bold" size={15} color={COLORS.textPrimary}>
              {isReportSubmitted
                ? "تم تقديم تقرير هذا الأسبوع"
                : "تقرير الأسبوع الحالي معلّق"}
            </AppText>
            <AppText size={12} color={COLORS.textSecondary}>
              {isReportSubmitted
                ? "شكرا على أمانتك في تقديم التقرير الأسبوعي"
                : "يرجى تسجيل تقريرك الأسبوعي لمتابعة الأنشطة والافتقاد"}
            </AppText>
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.reportActionButton,
            {
              backgroundColor: isReportSubmitted
                ? COLORS.primaryBackground
                : COLORS.primary,
            },
          ]}
          onPress={() => router.push(APP_ROUTES.servant.weeklyReport as any)}
        >
          <AppText
            size={13}
            weight="bold"
            color={isReportSubmitted ? COLORS.primary : COLORS.textLight}
          >
            {isReportSubmitted ? "عرض / تعديل" : "تقديم التقرير"}
          </AppText>
        </TouchableOpacity>
      </AppCard>

      {/* Group KPI Metrics */}
      <AppText
        weight="bold"
        size={17}
        color={COLORS.textPrimary}
        style={styles.sectionTitle}
      >
        مؤشرات أداء مجموعتي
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

        {/* Meeting Attendance */}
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
            حضور الاجتماع
          </AppText>
        </AppCard>

        {/* Liturgy Attendance */}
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
            حضور القداس
          </AppText>
        </AppCard>

        {/* Red Flags Count */}
        <AppCard style={styles.kpiCard}>
          <View
            style={[styles.kpiIcon, { backgroundColor: COLORS.dangerLight }]}
          >
            <Ionicons name="warning" size={22} color={COLORS.danger} />
          </View>
          <AppText
            weight="bold"
            size={24}
            color={COLORS.danger}
            style={styles.kpiValue}
          >
            {redFlags?.length || 0}
          </AppText>
          <AppText size={12} color={COLORS.textSecondary} align="center">
            تنبيهات الغياب
          </AppText>
        </AppCard>
      </View>

      {/* Quick Actions Bar */}
      <View style={styles.quickActionsGrid}>
        <TouchableOpacity
          style={styles.actionTile}
          onPress={() => router.push(APP_ROUTES.servant.attendanceLog as any)}
        >
          <Ionicons name="checkbox-outline" size={22} color={COLORS.primary} />
          <AppText size={13} weight="bold" color={COLORS.primary}>
            تسجيل الحضور
          </AppText>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionTile}
          onPress={() => router.push(APP_ROUTES.servant.myGroup as any)}
        >
          <Ionicons name="people-outline" size={22} color={COLORS.accent} />
          <AppText size={13} weight="bold" color={COLORS.accent}>
            دليل مجموعتي
          </AppText>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionTile}
          onPress={() => router.push(APP_ROUTES.servant.addYouth as any)}
        >
          <Ionicons
            name="person-add-outline"
            size={22}
            color={COLORS.success}
          />
          <AppText size={13} weight="bold" color={COLORS.success}>
            إضافة مخدوم
          </AppText>
        </TouchableOpacity>
      </View>

      {/* Birthdays Widget (Servant's Group) */}
      <BirthdaysWidget mode="servant" />

      {/* Group-Specific Red Flags Section */}
      <View style={styles.redFlagsHeaderRow}>
        <View style={styles.redFlagsTitleCol}>
          <AppText weight="bold" size={17} color={COLORS.textPrimary}>
            حالات الغياب العاجلة في مجموعتي
          </AppText>
          <AppText size={12} color={COLORS.textSecondary}>
            شباب منقطعين 3 أسابيع فأكثر عن الاجتماع أو التناول
          </AppText>
        </View>

        {redFlags && redFlags.length > 0 && (
          <AppBadge label={`${redFlags.length}`} variant="danger" />
        )}
      </View>

      {redFlags && redFlags.length > 0 ? (
        redFlags.map((item: RedFlagYouth) => (
          <AppCard key={String(item.youth.id)} style={styles.redFlagCard}>
            <View style={styles.redFlagCardTop}>
              <View style={styles.redFlagInfo}>
                <AppText weight="bold" size={16} color={COLORS.textPrimary}>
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

            {/* Direct Contact Actions */}
            <View style={styles.cardActionsRow}>
              {item.youth.phone ? (
                <>
                  <TouchableOpacity
                    style={[styles.contactButton, styles.callButton]}
                    onPress={() => makePhoneCall(item.youth.phone)}
                  >
                    <Ionicons name="call" size={16} color={COLORS.textLight} />
                    <AppText size={13} weight="bold" color={COLORS.textLight}>
                      اتصال
                    </AppText>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.contactButton, styles.whatsappButton]}
                    onPress={() => handleWhatsApp(item.youth.phone)}
                  >
                    <Ionicons
                      name="logo-whatsapp"
                      size={16}
                      color={COLORS.textLight}
                    />
                    <AppText size={13} weight="bold" color={COLORS.textLight}>
                      واتساب
                    </AppText>
                  </TouchableOpacity>
                </>
              ) : (
                <AppText size={12} color={COLORS.textMuted}>
                  لا يوجد رقم هاتف مسجل لهذا الشاب
                </AppText>
              )}
            </View>
          </AppCard>
        ))
      ) : (
        <AppCard style={styles.emptyCard}>
          <Ionicons
            name="checkmark-done-circle-outline"
            size={44}
            color={COLORS.success}
          />
          <AppText
            size={15}
            weight="bold"
            color={COLORS.success}
            style={styles.emptyTitle}
          >
            لا توجد حالات غياب في مجموعتك!
          </AppText>
          <AppText size={12} color={COLORS.textSecondary} align="center">
            جميع الشباب في مجموعتك ملتزمون بالحضور والافتقاد. استمر في خدمتهم
            الأمينة!
          </AppText>
        </AppCard>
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
  headerTextCol: {
    alignItems: "flex-end",
  },
  reportBanner: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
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
  sectionTitle: {
    textAlign: "right",
    marginBottom: 12,
  },
  kpiGrid: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 20,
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
  quickActionsGrid: {
    flexDirection: "row-reverse",
    gap: 10,
    marginBottom: 24,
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
    justifyContent: "flex-start",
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
    paddingVertical: 28,
    borderRadius: 16,
  },
  emptyTitle: {
    marginTop: 10,
    marginBottom: 4,
  },
});
