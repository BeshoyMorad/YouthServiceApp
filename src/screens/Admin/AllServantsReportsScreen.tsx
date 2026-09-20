import React, { useState, useMemo, useCallback } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { useAuth } from "@/context/AuthContext";
import { useAllWeeklyReports } from "@/hooks/useWeeklyReport";
import { useUsers } from "@/hooks/useUsers";
import { useAllVisits } from "@/hooks/useVisits";
import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppBadge } from "@/components/AppBadge";
import { AppTextInput } from "@/components/AppTextInput";
import { AppLoader } from "@/components/AppLoader";
import { COLORS } from "@/constants/colors";
import { ServantReport, UserRecord, VisitRecord } from "@/types";
import { getISOWeekNumber } from "@/utils/date";
import { makePhoneCall, openWhatsApp } from "@/utils/communication";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { OfflinePlaceholder } from "@/components/OfflinePlaceholder";
import { Ionicons } from "@expo/vector-icons";

export const AllServantsReportsScreen: React.FC = () => {
  const { user } = useAuth();
  const { isOnline } = useNetworkStatus();
  const currentWeek = getISOWeekNumber(new Date());

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedWeek, setSelectedWeek] = useState<number | "all">(currentWeek);
  const [statusTab, setStatusTab] = useState<"submitted" | "pending">(
    "submitted",
  );

  // Fetch Data
  const {
    data: allReports = [],
    isLoading: isReportsLoading,
    refetch: refetchReports,
    isRefetching: isReportsRefetching,
  } = useAllWeeklyReports();

  const {
    data: allUsers = [],
    isLoading: isUsersLoading,
    refetch: refetchUsers,
    isRefetching: isUsersRefetching,
  } = useUsers();

  const {
    data: allVisits = [],
    isLoading: isVisitsLoading,
    refetch: refetchVisits,
    isRefetching: isVisitsRefetching,
  } = useAllVisits();

  const isLoading = isReportsLoading || isUsersLoading || isVisitsLoading;
  const isRefreshing =
    isReportsRefetching || isUsersRefetching || isVisitsRefetching;

  const handleRefresh = async () => {
    await Promise.all([refetchReports(), refetchUsers(), refetchVisits()]);
  };

  // Only servants and admins who have teaching/service roles (ignore pure superAdmin observer in list)
  const activeServants = useMemo(() => {
    return allUsers.filter((u) => u.role === "servant" || u.role === "admin");
  }, [allUsers]);

  // Create lookup map for users by id
  const userMap = useMemo(() => {
    const map = new Map<string | number, UserRecord>();
    allUsers.forEach((u) => {
      map.set(String(u.id), u);
      map.set(u.id, u);
    });
    return map;
  }, [allUsers]);

  // Available weeks to choose from
  const availableWeeks = useMemo(() => {
    const weeksSet = new Set<number>();
    weeksSet.add(currentWeek);
    if (currentWeek > 1) weeksSet.add(currentWeek - 1);
    if (currentWeek > 2) weeksSet.add(currentWeek - 2);
    if (currentWeek > 3) weeksSet.add(currentWeek - 3);

    allReports.forEach((r) => {
      if (r.id) {
        const match = r.id.match(/Week(\d+)/i);
        if (match) weeksSet.add(parseInt(match[1], 10));
      }
      if (r.week_start_date) {
        weeksSet.add(getISOWeekNumber(r.week_start_date));
      }
    });

    return Array.from(weeksSet).sort((a, b) => b - a);
  }, [allReports, currentWeek]);

  // Get week number for a report
  const getReportWeekNum = useCallback(
    (r: ServantReport): number => {
      if (r.id) {
        const match = r.id.match(/Week(\d+)/i);
        if (match) return parseInt(match[1], 10);
      }
      if (r.week_start_date) {
        return getISOWeekNumber(r.week_start_date);
      }
      return currentWeek;
    },
    [currentWeek],
  );

  // Filtered submitted reports
  const filteredSubmittedReports = useMemo(() => {
    return allReports
      .filter((report) => {
        const weekNum = getReportWeekNum(report);
        if (selectedWeek !== "all" && weekNum !== selectedWeek) {
          return false;
        }

        const servant = userMap.get(report.servant_id);
        const servantName = servant?.name || "";
        const servantPhone = servant?.phone || "";

        if (searchQuery.trim()) {
          const query = searchQuery.toLowerCase().trim();
          const matchName = servantName.toLowerCase().includes(query);
          const matchPhone = servantPhone.includes(query);
          if (!matchName && !matchPhone) return false;
        }

        return true;
      })
      .sort((a, b) => getReportWeekNum(b) - getReportWeekNum(a));
  }, [allReports, selectedWeek, searchQuery, userMap, getReportWeekNum]);

  // Pending servants who haven't submitted for selected week
  const pendingServants = useMemo(() => {
    if (selectedWeek === "all") return [];

    const submittedServantIds = new Set<string>();
    allReports.forEach((r) => {
      if (getReportWeekNum(r) === selectedWeek) {
        submittedServantIds.add(String(r.servant_id));
      }
    });

    return activeServants.filter((servant) => {
      if (submittedServantIds.has(String(servant.id))) {
        return false;
      }
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchName = servant.name.toLowerCase().includes(query);
        const matchPhone = servant.phone.includes(query);
        if (!matchName && !matchPhone) return false;
      }
      return true;
    });
  }, [selectedWeek, allReports, activeServants, searchQuery, getReportWeekNum]);

  // Map of servant weekly visits: key = `${servant_id}_Week${weekNum}` -> { home: number, phone: number }
  const visitsSummaryMap = useMemo(() => {
    const map = new Map<string, { home: number; phone: number }>();
    allVisits.forEach((v: VisitRecord) => {
      if (!v.date) return;
      const week = getISOWeekNumber(v.date);
      const key = `${v.servant_id}_Week${week}`;
      const current = map.get(key) || { home: 0, phone: 0 };
      if (v.type === "home") {
        current.home += 1;
      } else {
        current.phone += 1;
      }
      map.set(key, current);
    });
    return map;
  }, [allVisits]);

  const handleWhatsAppReminder = (phone?: string) => {
    openWhatsApp(
      phone,
      "مساء الخير يغالي اخبارك ايه، استاذنك تسجل التقرير الاسبوعي بتاعك عشان المتابعة.",
    );
  };

  // Guard clause for authorized roles
  if (user?.role !== "admin" && user?.role !== "superAdmin") {
    return (
      <View style={styles.unauthorizedContainer}>
        <Ionicons name="lock-closed" size={48} color={COLORS.danger} />
        <AppText
          weight="bold"
          size={18}
          color={COLORS.textPrimary}
          style={styles.unauthText}
        >
          غير مصرح لك بالوصول
        </AppText>
        <AppText size={14} color={COLORS.textSecondary} align="center">
          هذه الصفحة مخصصة فقط لأمين الخدمة والمراقب العام لمتابعة تقارير
          الخدام.
        </AppText>
      </View>
    );
  }

  if (!isOnline && allReports.length === 0) {
    return (
      <OfflinePlaceholder
        title="لا يمكن عرض تقارير الخدام بدون إنترنت"
        message="أنت غير متصل بالإنترنت ولم يتم تحميل أو حفظ أي تقارير سابقة على هذا الجهاز. يرجى الاتصال بالإنترنت والضغط على إعادة المحاولة."
        onRetry={handleRefresh}
      />
    );
  }

  if (isLoading && allReports.length === 0) {
    return <AppLoader fullScreen message="جاري تحميل تقارير الخدام..." />;
  }

  const renderReportCard = ({ item }: { item: ServantReport }) => {
    const servant = userMap.get(item.servant_id);
    const weekNum = getReportWeekNum(item);
    const visitsKey = `${item.servant_id}_Week${weekNum}`;
    const visits = visitsSummaryMap.get(visitsKey) || { home: 0, phone: 0 };

    return (
      <AppCard style={styles.reportCard}>
        {/* Servant & Week Header */}
        <View style={styles.cardHeader}>
          <View style={styles.servantInfo}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={20} color={COLORS.primary} />
            </View>
            <View style={styles.servantTextCol}>
              <View style={styles.nameRow}>
                <AppText weight="bold" size={16} color={COLORS.textPrimary}>
                  {servant?.name || `خادم #${item.servant_id}`}
                </AppText>
                {servant?.role === "admin" && (
                  <AppBadge label="أمين خدمة" variant="accent" />
                )}
              </View>
              <AppText size={12} color={COLORS.textSecondary}>
                {servant?.phone || "بدون هاتف"}
              </AppText>
            </View>
          </View>

          <AppBadge label={`الأسبوع ${weekNum}`} variant="primary" />
        </View>

        {/* 4-Item Checklist Grid */}
        <View style={styles.checklistGrid}>
          {/* Lesson */}
          <View
            style={[
              styles.checkItem,
              item.prepared_lesson
                ? styles.checkItemSuccess
                : styles.checkItemFailed,
            ]}
          >
            <Ionicons
              name={item.prepared_lesson ? "checkmark-circle" : "close-circle"}
              size={18}
              color={item.prepared_lesson ? COLORS.success : COLORS.danger}
            />
            <AppText
              size={12}
              weight="semiBold"
              color={item.prepared_lesson ? COLORS.success : COLORS.textMuted}
            >
              تحضير الدرس
            </AppText>
          </View>

          {/* Liturgy */}
          <View
            style={[
              styles.checkItem,
              item.attended_liturgy
                ? styles.checkItemSuccess
                : styles.checkItemFailed,
            ]}
          >
            <Ionicons
              name={item.attended_liturgy ? "checkmark-circle" : "close-circle"}
              size={18}
              color={item.attended_liturgy ? COLORS.success : COLORS.danger}
            />
            <AppText
              size={12}
              weight="semiBold"
              color={item.attended_liturgy ? COLORS.success : COLORS.textMuted}
            >
              حضور القداس
            </AppText>
          </View>

          {/* Communion */}
          <View
            style={[
              styles.checkItem,
              item.communion ? styles.checkItemSuccess : styles.checkItemFailed,
            ]}
          >
            <Ionicons
              name={item.communion ? "checkmark-circle" : "close-circle"}
              size={18}
              color={item.communion ? COLORS.success : COLORS.danger}
            />
            <AppText
              size={12}
              weight="semiBold"
              color={item.communion ? COLORS.success : COLORS.textMuted}
            >
              التناول
            </AppText>
          </View>

          {/* Meeting */}
          <View
            style={[
              styles.checkItem,
              item.attended_meeting
                ? styles.checkItemSuccess
                : styles.checkItemFailed,
            ]}
          >
            <Ionicons
              name={item.attended_meeting ? "checkmark-circle" : "close-circle"}
              size={18}
              color={item.attended_meeting ? COLORS.success : COLORS.danger}
            />
            <AppText
              size={12}
              weight="semiBold"
              color={item.attended_meeting ? COLORS.success : COLORS.textMuted}
            >
              حضور الاجتماع
            </AppText>
          </View>
        </View>

        {/* Visits Row */}
        <View style={styles.visitsStatsRow}>
          <View style={styles.visitStatPill}>
            <Ionicons name="home-outline" size={15} color={COLORS.primary} />
            <AppText size={12} color={COLORS.textPrimary}>
              زيارات منزلية:{" "}
              <AppText weight="bold" size={12} color={COLORS.primary}>
                {visits.home}
              </AppText>
            </AppText>
          </View>

          <View style={styles.visitStatPill}>
            <Ionicons name="call-outline" size={15} color={COLORS.accent} />
            <AppText size={12} color={COLORS.textPrimary}>
              مكالمات هاتفية:{" "}
              <AppText weight="bold" size={12} color={COLORS.accent}>
                {visits.phone}
              </AppText>
            </AppText>
          </View>
        </View>

        {/* Notes if present */}
        {item.servant_notes ? (
          <View style={styles.notesBox}>
            <View style={styles.notesHeader}>
              <Ionicons
                name="document-text-outline"
                size={14}
                color={COLORS.textSecondary}
              />
              <AppText size={12} weight="bold" color={COLORS.textSecondary}>
                ملاحظات الخادم:
              </AppText>
            </View>
            <AppText
              size={13}
              color={COLORS.textPrimary}
              style={styles.notesContent}
            >
              {item.servant_notes}
            </AppText>
          </View>
        ) : null}

        {/* Contact actions */}
        {servant?.phone ? (
          <View style={styles.contactRow}>
            <TouchableOpacity
              style={styles.callButton}
              onPress={() => makePhoneCall(servant.phone)}
            >
              <Ionicons name="call" size={14} color={COLORS.primary} />
              <AppText size={12} weight="bold" color={COLORS.primary}>
                اتصال
              </AppText>
            </TouchableOpacity>
          </View>
        ) : null}
      </AppCard>
    );
  };

  const renderPendingCard = ({ item }: { item: UserRecord }) => {
    return (
      <AppCard style={[styles.reportCard, styles.pendingCard]}>
        <View style={styles.cardHeader}>
          <View style={styles.servantInfo}>
            <View style={[styles.avatar, styles.pendingAvatar]}>
              <Ionicons name="alert" size={20} color={COLORS.warning} />
            </View>
            <View style={styles.servantTextCol}>
              <View style={styles.nameRow}>
                <AppText weight="bold" size={16} color={COLORS.textPrimary}>
                  {item.name}
                </AppText>
                {item.role === "admin" && (
                  <AppBadge label="أمين خدمة" variant="accent" />
                )}
              </View>
              <AppText size={12} color={COLORS.textSecondary}>
                {item.phone}
              </AppText>
            </View>
          </View>

          <AppBadge label="معلّق" variant="warning" />
        </View>

        <View style={styles.pendingAlertBox}>
          <Ionicons name="time-outline" size={18} color={COLORS.warning} />
          <AppText
            size={12}
            color={COLORS.warning}
            weight="semiBold"
            style={styles.pendingAlertText}
          >
            لم يقم الخادم بتقديم التقرير للأسبوع {selectedWeek} بعد.
          </AppText>
        </View>

        <View style={styles.pendingActionsRow}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.callActionBtn]}
            onPress={() => makePhoneCall(item.phone)}
          >
            <Ionicons name="call" size={14} color={COLORS.primary} />
            <AppText size={12} weight="bold" color={COLORS.primary}>
              اتصال
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, styles.remindActionBtn]}
            onPress={() => handleWhatsAppReminder(item.phone)}
          >
            <Ionicons name="logo-whatsapp" size={14} color={COLORS.textLight} />
            <AppText size={12} weight="bold" color={COLORS.textLight}>
              إرسال تذكير
            </AppText>
          </TouchableOpacity>
        </View>
      </AppCard>
    );
  };

  return (
    <View style={styles.container}>
      {/* Offline Banner when showing cached data */}
      {!isOnline && (
        <View style={styles.offlineBanner}>
          <Ionicons name="cloud-offline-outline" size={18} color="#d97706" />
          <AppText size={12} weight="semiBold" color="#b45309">
            أنت في وضع عدم الاتصال. يتم عرض التقارير المحفوظة مؤقتاً.
          </AppText>
        </View>
      )}

      {/* Search Input */}
      <View style={styles.searchWrapper}>
        <AppTextInput
          placeholder="ابحث باسم الخادم أو رقم الهاتف..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          containerStyle={{ marginBottom: 0 }}
          rightIcon={
            <Ionicons name="search" size={20} color={COLORS.textMuted} />
          }
        />
      </View>

      {/* Week Selector Chips */}
      <View style={styles.weeksScrollWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.weeksScrollContent}
        >
          <TouchableOpacity
            style={[
              styles.weekChip,
              selectedWeek === "all" && styles.weekChipActive,
            ]}
            onPress={() => {
              setSelectedWeek("all");
              setStatusTab("submitted");
            }}
          >
            <AppText
              size={12}
              weight="bold"
              color={
                selectedWeek === "all" ? COLORS.textLight : COLORS.textSecondary
              }
            >
              كل الأسابيع
            </AppText>
          </TouchableOpacity>

          {availableWeeks.map((week) => {
            const isActive = selectedWeek === week;
            return (
              <TouchableOpacity
                key={week}
                style={[styles.weekChip, isActive && styles.weekChipActive]}
                onPress={() => setSelectedWeek(week)}
              >
                <AppText
                  size={12}
                  weight="bold"
                  color={isActive ? COLORS.textLight : COLORS.textSecondary}
                >
                  {week === currentWeek ? `الحالي (W${week})` : `أسبوع ${week}`}
                </AppText>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Tabs: Submitted vs Pending (only active if a single week is chosen) */}
      {selectedWeek !== "all" ? (
        <View style={styles.statusTabs}>
          <TouchableOpacity
            style={[
              styles.statusTabBtn,
              statusTab === "submitted" && styles.statusTabBtnActive,
            ]}
            onPress={() => setStatusTab("submitted")}
          >
            <AppText
              size={13}
              weight="bold"
              color={
                statusTab === "submitted"
                  ? COLORS.textLight
                  : COLORS.textSecondary
              }
            >
              تم التسليم ({filteredSubmittedReports.length})
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.statusTabBtn,
              statusTab === "pending" && styles.statusTabBtnActivePending,
            ]}
            onPress={() => setStatusTab("pending")}
          >
            <AppText
              size={13}
              weight="bold"
              color={
                statusTab === "pending"
                  ? COLORS.textLight
                  : COLORS.textSecondary
              }
            >
              معلّق ({pendingServants.length})
            </AppText>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* List */}
      {statusTab === "submitted" ? (
        <FlatList
          data={filteredSubmittedReports}
          keyExtractor={(item) =>
            item.id || `${item.servant_id}_${item.week_start_date}`
          }
          renderItem={renderReportCard}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={[COLORS.primary]}
            />
          }
          ListEmptyComponent={
            <AppCard style={styles.emptyCard}>
              <Ionicons
                name="document-text-outline"
                size={44}
                color={COLORS.borderDark}
              />
              <AppText
                size={15}
                weight="bold"
                color={COLORS.textPrimary}
                style={{ marginTop: 10 }}
              >
                لا توجد تقارير مطابقة
              </AppText>
              <AppText
                size={13}
                color={COLORS.textSecondary}
                align="center"
                style={{ marginTop: 4 }}
              >
                لم يتم العثور على تقارير مسلمة وفق معايير البحث المحددة.
              </AppText>
            </AppCard>
          }
        />
      ) : (
        <FlatList
          data={pendingServants}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderPendingCard}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={[COLORS.primary]}
            />
          }
          ListEmptyComponent={
            <AppCard style={styles.emptyCard}>
              <Ionicons
                name="checkmark-done-circle"
                size={48}
                color={COLORS.success}
              />
              <AppText
                size={15}
                weight="bold"
                color={COLORS.success}
                style={{ marginTop: 10 }}
              >
                ممتاز! تم تسليم جميع التقارير
              </AppText>
              <AppText
                size={13}
                color={COLORS.textSecondary}
                align="center"
                style={{ marginTop: 4 }}
              >
                جميع الخدام قاموا بتسليم تقاريرهم لهذا الأسبوع بنجاح.
              </AppText>
            </AppCard>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  unauthorizedContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: COLORS.background,
  },
  unauthText: {
    marginTop: 12,
    marginBottom: 6,
  },
  searchWrapper: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  weeksScrollWrapper: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  weeksScrollContent: {
    paddingHorizontal: 16,
    gap: 8,
    flexDirection: "row-reverse",
  },
  weekChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  weekChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  statusTabs: {
    flexDirection: "row-reverse",
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 4,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statusTabBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  },
  statusTabBtnActive: {
    backgroundColor: COLORS.primary,
  },
  statusTabBtnActivePending: {
    backgroundColor: COLORS.warning,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  reportCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pendingCard: {
    borderColor: COLORS.warningLight,
  },
  cardHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  servantInfo: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primaryBackground,
    justifyContent: "center",
    alignItems: "center",
  },
  pendingAvatar: {
    backgroundColor: COLORS.warningLight,
  },
  servantTextCol: {
    alignItems: "flex-end",
    flex: 1,
  },
  nameRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
  },
  checklistGrid: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  checkItem: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  checkItemSuccess: {
    backgroundColor: COLORS.successLight + "20",
    borderColor: COLORS.success + "40",
  },
  checkItemFailed: {
    backgroundColor: COLORS.dangerLight + "20",
    borderColor: COLORS.danger + "40",
  },
  visitsStatsRow: {
    flexDirection: "row-reverse",
    gap: 10,
    marginBottom: 10,
  },
  visitStatPill: {
    flex: 1,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  notesBox: {
    backgroundColor: COLORS.primaryBackground,
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
  },
  notesHeader: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  notesContent: {
    textAlign: "right",
    lineHeight: 18,
  },
  contactRow: {
    flexDirection: "row-reverse",
    justifyContent: "flex-end",
    borderTopWidth: 1,
    borderTopColor: COLORS.border + "40",
    paddingTop: 8,
  },
  callButton: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.primaryBackground,
  },
  pendingAlertBox: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.warningLight + "25",
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  pendingAlertText: {
    flex: 1,
    textAlign: "right",
  },
  pendingActionsRow: {
    flexDirection: "row-reverse",
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  callActionBtn: {
    backgroundColor: COLORS.primaryBackground,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  remindActionBtn: {
    backgroundColor: "#25D366",
  },
  emptyCard: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 32,
    borderRadius: 16,
  },
  offlineBanner: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#fef3c7",
    borderWidth: 1,
    borderColor: "#fde68a",
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 10,
  },
});
