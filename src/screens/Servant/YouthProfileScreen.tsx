import React, { useMemo } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Linking,
  Image,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { useYouthList } from "@/hooks/useYouthList";
import { useYouthLogs } from "@/hooks/useYouthLogs";
import { useDeleteYouth } from "@/hooks/useAddYouth";
import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppBadge } from "@/components/AppBadge";
import { AppButton } from "@/components/AppButton";
import { AppLoader } from "@/components/AppLoader";
import { COLORS } from "@/constants/colors";
import { STRINGS } from "@/constants/strings";
import { APP_ROUTES } from "@/navigation/routes";
import { formatArabicDate, toISODateString } from "@/utils/date";
import { calculate30DaySummary } from "@/utils/general";
import { makePhoneCall, openWhatsApp } from "@/utils/communication";
import { YouthLog } from "@/types";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { OfflinePlaceholder } from "@/components/OfflinePlaceholder";
import { OfflineBanner } from "@/components/OfflineBanner";
import { Ionicons } from "@expo/vector-icons";

export const YouthProfileScreen: React.FC = () => {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { isOnline } = useNetworkStatus();

  const { data: youthList, isLoading: isYouthLoading, refetch: refetchYouth } = useYouthList();
  const { data: logs, isLoading: isLogsLoading, refetch: refetchLogs } = useYouthLogs(id);
  const deleteYouthMutation = useDeleteYouth();

  const youth = useMemo(() => {
    return youthList?.find((y) => String(y.id) === String(id));
  }, [youthList, id]);

  const thirtyDaySummary = useMemo(() => {
    return calculate30DaySummary(logs || []);
  }, [logs]);

  const handleOpenMap = (gpsLocation?: string) => {
    if (gpsLocation) {
      Linking.openURL(
        `https://www.google.com/maps/search/?api=1&query=${gpsLocation}`,
      );
    }
  };

  const handleDeleteYouth = () => {
    if (!youth) return;
    Alert.alert(
      "تأكيد حذف المخدوم",
      `هل أنت متأكد من رغبتك في حذف بيانات "${youth.name}" نهائياً من الخدمة؟`,
      [
        { text: "إلغاء", style: "cancel" },
        {
          text: "حذف",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteYouthMutation.mutateAsync({
                id: youth.id,
                servant_id: youth.servant_id,
              });
              Alert.alert("تم الحذف", "تم حذف بيانات المخدوم بنجاح.", [
                {
                  text: "حسناً",
                  onPress: () => {
                    router.replace(
                      user?.role === "admin"
                        ? APP_ROUTES.admin.myGroup
                        : APP_ROUTES.servant.myGroup,
                    );
                  },
                },
              ]);
            } catch {
              Alert.alert("خطأ", "تعذر حذف المخدوم، يرجى المحاولة مرة أخرى.");
            }
          },
        },
      ],
    );
  };

  const handleRetry = () => {
    refetchYouth();
    refetchLogs();
  };

  if (!isOnline && !youth) {
    return (
      <OfflinePlaceholder
        title="بيانات المخدوم غير متوفرة دون اتصال"
        message="أنت غير متصل بالإنترنت ولم يتم تحميل ملف هذا المخدوم على هذا الجهاز من قبل. يرجى الاتصال بالإنترنت والمحاولة مجدداً."
        onRetry={handleRetry}
      />
    );
  }

  if (isYouthLoading || isLogsLoading) {
    return <AppLoader fullScreen message="جاري تحميل ملف المخدوم..." />;
  }

  if (!youth) {
    return (
      <View style={styles.notFoundContainer}>
        <Ionicons name="alert-circle-outline" size={64} color={COLORS.danger} />
        <AppText
          weight="bold"
          size={18}
          color={COLORS.textPrimary}
          style={styles.notFoundText}
        >
          لم يتم العثور على بيانات هذا الابن
        </AppText>
        <AppButton
          title="الرجوع"
          variant="outline"
          onPress={() => router.back()}
        />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
    >
      <OfflineBanner />

      {/* Header Profile Card */}
      <AppCard style={styles.profileCard}>
        {youth.photo_url ? (
          <Image
            source={{ uri: youth.photo_url }}
            style={styles.avatarLargeImage}
          />
        ) : (
          <View style={styles.avatarLarge}>
            <AppText weight="bold" size={28} color={COLORS.primary}>
              {youth.name.slice(0, 1)}
            </AppText>
          </View>
        )}

        <AppText
          weight="bold"
          size={22}
          color={COLORS.textPrimary}
          align="center"
        >
          {youth.name}
        </AppText>

        <AppText
          size={13}
          color={COLORS.textSecondary}
          align="center"
          style={styles.birthdateText}
        >
          تاريخ الميلاد: {toISODateString(new Date(youth.birthdate))}
        </AppText>

        {/* Address & GPS */}
        {youth.address ? (
          <View style={styles.infoRowCenter}>
            <Ionicons name="location" size={16} color={COLORS.primary} />
            <AppText size={14} color={COLORS.textPrimary}>
              {youth.address}
            </AppText>
          </View>
        ) : null}

        {youth.gps_location ? (
          <TouchableOpacity
            style={styles.mapLinkBtn}
            onPress={() => handleOpenMap(youth.gps_location)}
          >
            <Ionicons name="map-outline" size={16} color={COLORS.primary} />
            <AppText weight="bold" size={13} color={COLORS.primary}>
              {STRINGS.openMap}
            </AppText>
          </TouchableOpacity>
        ) : null}

        {/* Talent & Notes Badges */}
        {youth.talent ? (
          <View style={styles.talentBox}>
            <Ionicons name="sparkles" size={16} color={COLORS.accent} />
            <AppText size={13} color={COLORS.accentDark} weight="semiBold">
              الموهبة: {youth.talent}
            </AppText>
          </View>
        ) : null}

        {/* Contact Numbers Section */}
        <View style={styles.contactSection}>
          {/* Youth Mobile */}
          {youth.phone ? (
            <View style={styles.phoneActionRow}>
              <View style={styles.phoneLabelCol}>
                <AppText weight="bold" size={14} color={COLORS.textPrimary}>
                  موبايل الشاب: {youth.phone}
                </AppText>
              </View>
              <View style={styles.buttonsGroup}>
                <TouchableOpacity
                  style={[styles.actionIconBtn, styles.callBtn]}
                  onPress={() => makePhoneCall(youth.phone)}
                >
                  <Ionicons name="call" size={16} color={COLORS.textLight} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionIconBtn, styles.waBtn]}
                  onPress={() => openWhatsApp(youth.phone)}
                >
                  <Ionicons
                    name="logo-whatsapp"
                    size={16}
                    color={COLORS.textLight}
                  />
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          {/* Father Mobile */}
          {youth.father_phone ? (
            <View style={styles.phoneActionRow}>
              <View style={styles.phoneLabelCol}>
                <AppText size={13} color={COLORS.textSecondary}>
                  والد الشاب: {youth.father_phone}
                </AppText>
              </View>
              <View style={styles.buttonsGroup}>
                <TouchableOpacity
                  style={[styles.actionIconBtn, styles.callBtn]}
                  onPress={() => makePhoneCall(youth.father_phone)}
                >
                  <Ionicons name="call" size={16} color={COLORS.textLight} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionIconBtn, styles.waBtn]}
                  onPress={() => openWhatsApp(youth.father_phone)}
                >
                  <Ionicons
                    name="logo-whatsapp"
                    size={16}
                    color={COLORS.textLight}
                  />
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          {/* Mother Mobile */}
          {youth.mother_phone ? (
            <View style={styles.phoneActionRow}>
              <View style={styles.phoneLabelCol}>
                <AppText size={13} color={COLORS.textSecondary}>
                  والدة الشاب: {youth.mother_phone}
                </AppText>
              </View>
              <View style={styles.buttonsGroup}>
                <TouchableOpacity
                  style={[styles.actionIconBtn, styles.callBtn]}
                  onPress={() => makePhoneCall(youth.mother_phone)}
                >
                  <Ionicons name="call" size={16} color={COLORS.textLight} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionIconBtn, styles.waBtn]}
                  onPress={() => openWhatsApp(youth.mother_phone)}
                >
                  <Ionicons
                    name="logo-whatsapp"
                    size={16}
                    color={COLORS.textLight}
                  />
                </TouchableOpacity>
              </View>
            </View>
          ) : null}
        </View>

        {youth.notes ? (
          <View style={styles.notesContainer}>
            <AppText weight="semiBold" size={13} color={COLORS.textSecondary}>
              ملاحظات:
            </AppText>
            <AppText
              size={13}
              color={COLORS.textPrimary}
              style={styles.notesText}
            >
              {youth.notes}
            </AppText>
          </View>
        ) : null}

        {/* Profile Management Actions */}
        {user?.role !== "superAdmin" && (
          <View style={styles.profileManageRow}>
            <TouchableOpacity
              style={styles.editProfileBtn}
              onPress={() =>
                router.push(
                  user?.role === "admin"
                    ? APP_ROUTES.admin.editYouth(youth.id)
                    : APP_ROUTES.servant.editYouth(youth.id),
                )
              }
            >
              <Ionicons
                name="create-outline"
                size={16}
                color={COLORS.primary}
              />
              <AppText size={13} weight="bold" color={COLORS.primary}>
                تعديل البيانات
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deleteProfileBtn}
              onPress={handleDeleteYouth}
              disabled={deleteYouthMutation.isPending}
            >
              <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
              <AppText size={13} weight="bold" color={COLORS.danger}>
                {deleteYouthMutation.isPending
                  ? "جاري الحذف..."
                  : "حذف المخدوم"}
              </AppText>
            </TouchableOpacity>
          </View>
        )}
      </AppCard>

      {/* 30-Day Activity Summary Card (Module 4 Requirement) */}
      <AppCard style={styles.summaryCard}>
        <View style={styles.summaryHeaderRow}>
          <Ionicons name="stats-chart" size={20} color={COLORS.primary} />
          <AppText weight="bold" size={17} color={COLORS.primary}>
            {STRINGS.last30DaysActivity}
          </AppText>
        </View>
        <AppText
          size={12}
          color={COLORS.textSecondary}
          style={styles.summarySub}
        >
          مؤشرات الحضور والتفاعل خلال آخر شهر ({thirtyDaySummary.totalLogs}{" "}
          لقاءات مسجلة)
        </AppText>

        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Ionicons name="sunny" size={22} color={COLORS.accent} />
            <AppText weight="bold" size={18} color={COLORS.textPrimary}>
              {thirtyDaySummary.liturgyCount}
            </AppText>
            <AppText size={11} color={COLORS.textSecondary}>
              {STRINGS.attendedLiturgies}
            </AppText>
          </View>

          <View style={styles.statBox}>
            <Ionicons name="people" size={22} color={COLORS.primary} />
            <AppText weight="bold" size={18} color={COLORS.textPrimary}>
              {thirtyDaySummary.meetingCount}
            </AppText>
            <AppText size={11} color={COLORS.textSecondary}>
              {STRINGS.attendedMeetings}
            </AppText>
          </View>

          <View style={styles.statBox}>
            <Ionicons name="wine" size={22} color={COLORS.danger} />
            <AppText weight="bold" size={18} color={COLORS.textPrimary}>
              {thirtyDaySummary.communionCount}
            </AppText>
            <AppText size={11} color={COLORS.textSecondary}>
              {STRINGS.receivedCommunions}
            </AppText>
          </View>

          <View style={styles.statBox}>
            <Ionicons name="heart" size={22} color={COLORS.success} />
            <AppText weight="bold" size={18} color={COLORS.textPrimary}>
              {thirtyDaySummary.confessionCount}
            </AppText>
            <AppText size={11} color={COLORS.textSecondary}>
              {STRINGS.confessionsDone}
            </AppText>
          </View>
        </View>

        {/* Recent Behaviors */}
        {thirtyDaySummary.recentBehaviors.length > 0 ? (
          <View style={styles.behaviorTagsContainer}>
            <AppText
              weight="semiBold"
              size={12}
              color={COLORS.textSecondary}
              style={styles.behaviorTitle}
            >
              تقييمات السلوك المسجلة:
            </AppText>
            <View style={styles.tagsRow}>
              {thirtyDaySummary.recentBehaviors.slice(0, 4).map((b, idx) => (
                <AppBadge key={idx} label={b} variant="primary" size="small" />
              ))}
            </View>
          </View>
        ) : null}
      </AppCard>

      {/* Attendance Log History */}
      <View style={styles.sectionHeaderBetween}>
        <AppText weight="bold" size={18} color={COLORS.textPrimary}>
          {STRINGS.attendanceHistory}
        </AppText>
      </View>

      {!logs || logs.length === 0 ? (
        <AppCard style={styles.emptyLogsCard}>
          <Ionicons
            name="calendar-outline"
            size={40}
            color={COLORS.borderDark}
          />
          <AppText
            size={14}
            color={COLORS.textMuted}
            align="center"
            style={styles.emptyLogsText}
          >
            {STRINGS.noLogsYet}
          </AppText>
        </AppCard>
      ) : (
        logs.map((log: YouthLog, index: number) => (
          <AppCard key={log.id ? String(log.id) : index} style={styles.logCard}>
            <View style={styles.logHeader}>
              <Ionicons name="calendar" size={16} color={COLORS.primary} />
              <AppText weight="bold" size={14} color={COLORS.textPrimary}>
                {formatArabicDate(log.date)}
              </AppText>
            </View>

            <View style={styles.logIndicatorsRow}>
              <View
                style={[
                  styles.indicator,
                  log.liturgy
                    ? styles.indicatorActive
                    : styles.indicatorInactive,
                ]}
              >
                <Ionicons
                  name={log.liturgy ? "checkmark-circle" : "close-circle"}
                  size={16}
                  color={log.liturgy ? COLORS.success : COLORS.textMuted}
                />
                <AppText
                  size={12}
                  color={log.liturgy ? COLORS.textPrimary : COLORS.textMuted}
                >
                  قداس
                </AppText>
              </View>

              <View
                style={[
                  styles.indicator,
                  log.meeting
                    ? styles.indicatorActive
                    : styles.indicatorInactive,
                ]}
              >
                <Ionicons
                  name={log.meeting ? "checkmark-circle" : "close-circle"}
                  size={16}
                  color={log.meeting ? COLORS.success : COLORS.textMuted}
                />
                <AppText
                  size={12}
                  color={log.meeting ? COLORS.textPrimary : COLORS.textMuted}
                >
                  اجتماع
                </AppText>
              </View>

              <View
                style={[
                  styles.indicator,
                  log.communion
                    ? styles.indicatorActive
                    : styles.indicatorInactive,
                ]}
              >
                <Ionicons
                  name={log.communion ? "checkmark-circle" : "close-circle"}
                  size={16}
                  color={log.communion ? COLORS.success : COLORS.textMuted}
                />
                <AppText
                  size={12}
                  color={log.communion ? COLORS.textPrimary : COLORS.textMuted}
                >
                  تناول
                </AppText>
              </View>

              <View
                style={[
                  styles.indicator,
                  log.confession
                    ? styles.indicatorActive
                    : styles.indicatorInactive,
                ]}
              >
                <Ionicons
                  name={log.confession ? "checkmark-circle" : "close-circle"}
                  size={16}
                  color={log.confession ? COLORS.success : COLORS.textMuted}
                />
                <AppText
                  size={12}
                  color={log.confession ? COLORS.textPrimary : COLORS.textMuted}
                >
                  اعتراف
                </AppText>
              </View>
            </View>

            {log.behavior ? (
              <View style={styles.behaviorRow}>
                <AppText
                  size={12}
                  color={COLORS.textSecondary}
                  weight="semiBold"
                >
                  السلوك: {log.behavior}
                </AppText>
              </View>
            ) : null}
          </AppCard>
        ))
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
  notFoundContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: COLORS.background,
  },
  notFoundText: {
    marginVertical: 16,
  },
  profileCard: {
    alignItems: "center",
    padding: 20,
    marginBottom: 16,
    borderRadius: 20,
  },
  avatarLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primaryBackground,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    borderWidth: 2,
    borderColor: COLORS.primaryLight,
  },
  avatarLargeImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  birthdateText: {
    marginTop: 2,
    marginBottom: 8,
  },
  infoRowCenter: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  mapLinkBtn: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.primaryBackground,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 12,
    marginBottom: 10,
  },
  talentBox: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.accentLight,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 12,
    marginBottom: 12,
  },
  contactSection: {
    width: "100%",
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
    gap: 8,
  },
  phoneActionRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  phoneLabelCol: {
    alignItems: "flex-end",
  },
  buttonsGroup: {
    flexDirection: "row-reverse",
    gap: 8,
  },
  actionIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  callBtn: {
    backgroundColor: COLORS.primary,
  },
  waBtn: {
    backgroundColor: "#25D366",
  },
  notesContainer: {
    marginTop: 14,
    padding: 12,
    backgroundColor: COLORS.background,
    borderRadius: 10,
    width: "100%",
  },
  notesText: {
    marginTop: 4,
    lineHeight: 18,
  },
  profileManageRow: {
    flexDirection: "row-reverse",
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    width: "100%",
  },
  editProfileBtn: {
    flex: 1,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.primaryBackground,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  deleteProfileBtn: {
    flex: 1,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.dangerLight + "20",
    borderWidth: 1,
    borderColor: COLORS.danger,
  },
  summaryCard: {
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: COLORS.primaryBackground,
  },
  summaryHeaderRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
  },
  summarySub: {
    textAlign: "right",
    marginTop: 2,
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: "row-reverse",
    gap: 8,
  },
  statBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.background,
    paddingVertical: 10,
    borderRadius: 12,
  },
  behaviorTagsContainer: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
  },
  behaviorTitle: {
    textAlign: "right",
    marginBottom: 6,
  },
  tagsRow: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    gap: 6,
  },
  sectionHeaderBetween: {
    marginBottom: 12,
  },
  emptyLogsCard: {
    alignItems: "center",
    padding: 28,
  },
  emptyLogsText: {
    marginTop: 8,
  },
  logCard: {
    marginBottom: 10,
    borderRadius: 14,
    padding: 14,
  },
  logHeader: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  logIndicatorsRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-around",
    backgroundColor: COLORS.background,
    padding: 8,
    borderRadius: 10,
  },
  indicator: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
  },
  indicatorActive: {
    opacity: 1,
  },
  indicatorInactive: {
    opacity: 0.5,
  },
  behaviorRow: {
    marginTop: 8,
    alignItems: "flex-end",
  },
  logNotes: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
});
