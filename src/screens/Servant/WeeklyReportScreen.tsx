import React, { useState, useMemo } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Switch,
  Alert,
} from "react-native";
import { useAuth } from "@/context/AuthContext";
import {
  useWeeklyReport,
  useUpsertWeeklyReport,
} from "@/hooks/useWeeklyReport";
import { useVisits, useDeleteVisit } from "@/hooks/useVisits";
import { useMyGroup } from "@/hooks/useMyGroup";
import { useYouthList } from "@/hooks/useYouthList";
import { AddVisitModal } from "./components/AddVisitModal";
import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppTextInput } from "@/components/AppTextInput";
import { AppButton } from "@/components/AppButton";
import { AppLoader } from "@/components/AppLoader";
import { COLORS } from "@/constants/colors";
import { STRINGS } from "@/constants/strings";
import {
  toISODateString,
  getISOWeekNumber,
  getWeekStartDate,
} from "@/utils/date";
import { generateReportId } from "@/utils/general";
import { ServantReport, VisitRecord } from "@/types";
import { Ionicons } from "@expo/vector-icons";

export const WeeklyReportScreen: React.FC = () => {
  const { user } = useAuth();
  const servantIdentifier = user?.id ?? "";

  const currentDate = new Date();
  const weekNumber = getISOWeekNumber(currentDate);
  const weekStartDate = getWeekStartDate(currentDate);

  // Queries
  const { data: existingReport, isLoading: isReportLoading } = useWeeklyReport(
    servantIdentifier,
    currentDate,
  );
  const { data: visitsList, isLoading: isVisitsLoading } =
    useVisits(servantIdentifier);
  const { data: myYouth } = useMyGroup(servantIdentifier);
  const { data: allYouth } = useYouthList();

  // Mutations
  const upsertReportMutation = useUpsertWeeklyReport();
  const deleteVisitMutation = useDeleteVisit();

  // Local user edits for personal prep
  const [userEdits, setUserEdits] = useState<Partial<ServantReport>>({});

  // Derive report state directly during render by combining server report with local edits
  const reportState: ServantReport = useMemo(() => {
    const base: ServantReport = existingReport || {
      id: generateReportId(servantIdentifier, weekNumber),
      servant_id: servantIdentifier,
      week_start_date: weekStartDate,
      prepared_lesson: false,
      attended_liturgy: false,
      communion: false,
      attended_meeting: false,
      servant_notes: "",
    };

    return {
      ...base,
      ...userEdits,
    };
  }, [existingReport, servantIdentifier, weekNumber, weekStartDate, userEdits]);

  // Visit Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [visitType, setVisitType] = useState<"home" | "phone">("home");
  const [selectedVisitForEdit, setSelectedVisitForEdit] =
    useState<VisitRecord | null>(null);

  const handleToggle = (field: keyof ServantReport) => {
    setUserEdits((prev) => ({
      ...prev,
      [field]: !reportState[field],
    }));
  };

  const handleSaveReport = async () => {
    try {
      await upsertReportMutation.mutateAsync(reportState);
      setUserEdits({});
      Alert.alert("نجاح", STRINGS.weeklyReportSavedSuccess);
    } catch (error) {
      console.error("[WeeklyReportScreen] Save report error:", error);
      Alert.alert(
        "خطأ",
        "حدث خطأ أثناء حفظ التقرير الأسبوعي، يرجى إعادة المحاولة.",
      );
    }
  };

  const handleOpenAddVisit = (type: "home" | "phone") => {
    setSelectedVisitForEdit(null);
    setVisitType(type);
    setModalVisible(true);
  };

  const handleOpenEditVisit = (visit: VisitRecord) => {
    setSelectedVisitForEdit(visit);
    setVisitType(visit.type);
    setModalVisible(true);
  };

  const handleDeleteVisit = (visit: VisitRecord) => {
    const youthName = getYouthName(visit.youth_id);
    Alert.alert(
      "تأكيد حذف الافتقاد",
      `هل أنت متأكد من رغبتك في حذف هذا الافتقاد لـ "${youthName}"؟`,
      [
        { text: "إلغاء", style: "cancel" },
        {
          text: "حذف",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteVisitMutation.mutateAsync({
                id: visit.id,
                servant_id: servantIdentifier,
              });
              Alert.alert("نجاح", "تم حذف الافتقاد بنجاح.");
            } catch (error) {
              console.error("[WeeklyReportScreen] Delete visit error:", error);
              Alert.alert("خطأ", "تعذر حذف الافتقاد، يرجى المحاولة مرة أخرى.");
            }
          },
        },
      ],
    );
  };

  const homeVisits = (visitsList || []).filter((v) => v.type === "home");
  const phoneVisits = (visitsList || []).filter((v) => v.type === "phone");

  const getYouthName = (youthId: string | number) => {
    const found =
      myYouth?.find((y) => String(y.id) === String(youthId)) ||
      allYouth?.find((y) => String(y.id) === String(youthId));
    return found ? found.name : `مخدوم #${youthId}`;
  };

  if (isReportLoading && !existingReport) {
    return <AppLoader fullScreen message="جاري تحميل التقرير الأسبوعي..." />;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Week Banner */}
      <AppCard style={styles.weekBannerCard}>
        <View style={styles.weekHeader}>
          <View style={styles.calendarIconWrapper}>
            <Ionicons
              name="calendar-outline"
              size={24}
              color={COLORS.primary}
            />
          </View>
          <View style={styles.weekTitleCol}>
            <AppText weight="bold" size={18} color={COLORS.textPrimary}>
              {STRINGS.weekBanner} {weekNumber}
            </AppText>
            <AppText size={13} color={COLORS.textSecondary}>
              بداية الأسبوع: {weekStartDate}
            </AppText>
          </View>
        </View>

        {/* Sync Weekly Report Button */}
        <AppButton
          title={STRINGS.syncWeeklyReport}
          variant="primary"
          size="medium"
          loading={upsertReportMutation.isPending}
          onPress={handleSaveReport}
          style={styles.syncBtn}
          icon={
            <Ionicons
              name="cloud-upload-outline"
              size={20}
              color={COLORS.textLight}
            />
          }
        />
      </AppCard>

      {/* Personal Spiritual Preparation Section */}
      <AppCard style={styles.sectionCard}>
        <AppText
          weight="bold"
          size={16}
          color={COLORS.primary}
          style={styles.sectionTitle}
        >
          {STRINGS.personalPrepSection}
        </AppText>

        <View style={styles.togglesList}>
          {/* Prepared Lesson */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleLabelGroup}>
              <Ionicons name="book-outline" size={20} color={COLORS.primary} />
              <AppText weight="semiBold" size={14} color={COLORS.textPrimary}>
                {STRINGS.preparedLessonLabel}
              </AppText>
            </View>

            <Switch
              value={reportState.prepared_lesson}
              onValueChange={() => handleToggle("prepared_lesson")}
              trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
              thumbColor={
                reportState.prepared_lesson ? COLORS.primary : "#f4f3f4"
              }
            />
          </View>

          {/* Attended Liturgy */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleLabelGroup}>
              <Ionicons name="sunny-outline" size={20} color={COLORS.accent} />
              <AppText weight="semiBold" size={14} color={COLORS.textPrimary}>
                {STRINGS.attendedLiturgyLabel}
              </AppText>
            </View>

            <Switch
              value={reportState.attended_liturgy}
              onValueChange={() => handleToggle("attended_liturgy")}
              trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
              thumbColor={
                reportState.attended_liturgy ? COLORS.primary : "#f4f3f4"
              }
            />
          </View>

          {/* Communion */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleLabelGroup}>
              <Ionicons name="wine-outline" size={20} color={COLORS.danger} />
              <AppText weight="semiBold" size={14} color={COLORS.textPrimary}>
                {STRINGS.communionServiceLabel}
              </AppText>
            </View>

            <Switch
              value={reportState.communion}
              onValueChange={() => handleToggle("communion")}
              trackColor={{ false: COLORS.border, true: COLORS.dangerLight }}
              thumbColor={reportState.communion ? COLORS.danger : "#f4f3f4"}
            />
          </View>

          {/* Attended Meeting */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleLabelGroup}>
              <Ionicons
                name="people-outline"
                size={20}
                color={COLORS.primary}
              />
              <AppText weight="semiBold" size={14} color={COLORS.textPrimary}>
                {STRINGS.attendedMeetingLabel}
              </AppText>
            </View>

            <Switch
              value={reportState.attended_meeting}
              onValueChange={() => handleToggle("attended_meeting")}
              trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
              thumbColor={
                reportState.attended_meeting ? COLORS.primary : "#f4f3f4"
              }
            />
          </View>
        </View>

        {/* Servant Notes */}
        <AppTextInput
          label={STRINGS.servantNotesLabel}
          placeholder={STRINGS.servantNotesPlaceholder}
          value={reportState.servant_notes}
          onChangeText={(text) =>
            setUserEdits((prev) => ({ ...prev, servant_notes: text }))
          }
          multiline
          numberOfLines={3}
          style={styles.notesInput}
        />
      </AppCard>

      {/* Home Visits Section */}
      <AppCard style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="home" size={18} color={COLORS.primary} />
            <AppText weight="bold" size={16} color={COLORS.textPrimary}>
              {STRINGS.homeVisitsSection}{" "}
              {isVisitsLoading && !visitsList ? "" : `(${homeVisits.length})`}
            </AppText>
          </View>

          <TouchableOpacity
            style={styles.addVisitChip}
            onPress={() => handleOpenAddVisit("home")}
          >
            <Ionicons name="add" size={16} color={COLORS.primary} />
            <AppText weight="bold" size={12} color={COLORS.primary}>
              زيارة
            </AppText>
          </TouchableOpacity>
        </View>

        {isVisitsLoading && !visitsList ? (
          <AppLoader message="جاري تحميل الزيارات المنزلية..." />
        ) : homeVisits.length === 0 ? (
          <AppText
            size={13}
            color={COLORS.textMuted}
            align="center"
            style={styles.emptySub}
          >
            لم تسجل زيارات منزلية لهذا الأسبوع بعد.
          </AppText>
        ) : (
          homeVisits.map((v: VisitRecord) => (
            <View key={v.id} style={styles.visitItem}>
              <View style={styles.visitItemHeader}>
                <View style={styles.visitYouthNameRow}>
                  <AppText weight="bold" size={14} color={COLORS.textPrimary}>
                    {getYouthName(v.youth_id)}
                  </AppText>
                  <AppText size={12} color={COLORS.textMuted}>
                    • {toISODateString(new Date(v.date))}
                  </AppText>
                </View>

                <View style={styles.visitActionButtons}>
                  <TouchableOpacity
                    style={styles.visitActionIconBtn}
                    onPress={() => handleOpenEditVisit(v)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons
                      name="pencil-outline"
                      size={16}
                      color={COLORS.primary}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.visitActionIconBtn}
                    onPress={() => handleDeleteVisit(v)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={16}
                      color={COLORS.danger}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <AppText
                size={13}
                color={COLORS.textSecondary}
                style={styles.visitNotes}
              >
                {v.notes}
              </AppText>
            </View>
          ))
        )}
      </AppCard>

      {/* Phone Visits Section */}
      <AppCard style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="call" size={18} color={COLORS.accentDark} />
            <AppText weight="bold" size={16} color={COLORS.textPrimary}>
              {STRINGS.phoneVisitsSection}{" "}
              {isVisitsLoading && !visitsList ? "" : `(${phoneVisits.length})`}
            </AppText>
          </View>

          <TouchableOpacity
            style={styles.addVisitChip}
            onPress={() => handleOpenAddVisit("phone")}
          >
            <Ionicons name="add" size={16} color={COLORS.primary} />
            <AppText weight="bold" size={12} color={COLORS.primary}>
              مكالمة
            </AppText>
          </TouchableOpacity>
        </View>

        {isVisitsLoading && !visitsList ? (
          <AppLoader message="جاري تحميل الافتقاد التليفوني..." />
        ) : phoneVisits.length === 0 ? (
          <AppText
            size={13}
            color={COLORS.textMuted}
            align="center"
            style={styles.emptySub}
          >
            لم تسجل مكالمات افتقاد تليفونية لهذا الأسبوع بعد.
          </AppText>
        ) : (
          phoneVisits.map((v: VisitRecord) => (
            <View key={v.id} style={styles.visitItem}>
              <View style={styles.visitItemHeader}>
                <View style={styles.visitYouthNameRow}>
                  <AppText weight="bold" size={14} color={COLORS.textPrimary}>
                    {getYouthName(v.youth_id)}
                  </AppText>
                  <AppText size={12} color={COLORS.textMuted}>
                    • {toISODateString(new Date(v.date))}
                  </AppText>
                </View>

                <View style={styles.visitActionButtons}>
                  <TouchableOpacity
                    style={styles.visitActionIconBtn}
                    onPress={() => handleOpenEditVisit(v)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons
                      name="pencil-outline"
                      size={16}
                      color={COLORS.primary}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.visitActionIconBtn}
                    onPress={() => handleDeleteVisit(v)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={16}
                      color={COLORS.danger}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <AppText
                size={13}
                color={COLORS.textSecondary}
                style={styles.visitNotes}
              >
                {v.notes}
              </AppText>
            </View>
          ))
        )}
      </AppCard>

      {/* Add / Edit Visit Modal */}
      <AddVisitModal
        visible={modalVisible}
        onClose={() => {
          setModalVisible(false);
          setSelectedVisitForEdit(null);
        }}
        visitType={visitType}
        servantId={servantIdentifier}
        myYouth={myYouth || []}
        initialVisit={selectedVisitForEdit}
      />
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
    paddingBottom: 48,
    gap: 14,
  },
  weekBannerCard: {
    borderRadius: 18,
    padding: 16,
    backgroundColor: COLORS.primaryBackground,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
  },
  weekHeader: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
  },
  calendarIconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  weekTitleCol: {
    flex: 1,
    alignItems: "flex-end",
  },
  sectionCard: {
    borderRadius: 18,
    padding: 16,
  },
  sectionTitle: {
    textAlign: "right",
    marginBottom: 12,
  },
  togglesList: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    marginBottom: 12,
  },
  toggleRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  toggleLabelGroup: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
  },
  notesInput: {
    height: 70,
    textAlignVertical: "top",
  },
  sectionHeaderRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitleRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
  },
  addVisitChip: {
    flexDirection: "row-reverse",
    alignItems: "center",
    backgroundColor: COLORS.primaryBackground,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  emptySub: {
    marginVertical: 12,
  },
  visitItem: {
    backgroundColor: COLORS.background,
    padding: 10,
    borderRadius: 12,
    marginTop: 8,
  },
  visitItemHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  visitYouthNameRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  visitActionButtons: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
  },
  visitActionIconBtn: {
    padding: 4,
  },
  visitNotes: {
    textAlign: "right",
  },
  syncBtn: {
    marginTop: 12,
  },
});
