import React, { useState, useMemo } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  Switch,
  Alert,
} from "react-native";
import { useYouthMap } from "@/hooks/useYouthMap";
import { useAttendanceByDate } from "@/hooks/useAttendanceByDate";
import { useOfflineAttendanceMutation } from "@/hooks/useOfflineAttendanceMutation";
import { useSyncStatus } from "@/hooks/useSyncStatus";
import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppTextInput } from "@/components/AppTextInput";
import { AppButton } from "@/components/AppButton";
import { AppLoader } from "@/components/AppLoader";
import { AppDatePicker } from "@/components/AppDatePicker";
import { COLORS } from "@/constants/colors";
import { STRINGS } from "@/constants/strings";
import { toISODateString } from "@/utils/date";
import { generateLogId } from "@/utils/general";
import { YouthRecord, YouthLog } from "@/types";
import { OfflinePlaceholder } from "@/components/OfflinePlaceholder";
import { OfflineBanner } from "@/components/OfflineBanner";
import { Ionicons } from "@expo/vector-icons";

export const AttendanceLogScreen: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState<string>(
    toISODateString(new Date()),
  );
  const [searchQuery, setSearchQuery] = useState("");

  // User edits map: tracks local modifications before saving
  const [userEdits, setUserEdits] = useState<Record<string, Partial<YouthLog>>>(
    {},
  );

  // Instant O(1) Youth hash map & list
  const { youthList: targetYouthList, youthMap, isLoading: isAllYouthLoading } =
    useYouthMap();

  // Offline status & pending sync queue monitor
  const { isOnline } = useSyncStatus();

  // Query existing logs for the selected date
  const { data: dateLogs, isLoading: isLogsLoading } =
    useAttendanceByDate(selectedDate);
  const offlineAttendanceMutation = useOfflineAttendanceMutation();

  // Reset user edits if selected date changes
  const [prevDate, setPrevDate] = useState(selectedDate);
  if (prevDate !== selectedDate) {
    setPrevDate(selectedDate);
    setUserEdits({});
  }

  // Index dateLogs into an O(1) Map by youth_id to prevent O(N*M) nested loops
  const dateLogsMap = useMemo(() => {
    const map = new Map<string, YouthLog>();
    (dateLogs || []).forEach((l) => {
      map.set(String(l.youth_id), l);
    });
    return map;
  }, [dateLogs]);

  // Derive complete attendance map combining server logs, defaults, and local edits in O(N) linear time
  const attendanceState: Record<string, YouthLog> = useMemo(() => {
    const state: Record<string, YouthLog> = {};

    targetYouthList.forEach((youth) => {
      const key = String(youth.id);
      const existingLog = dateLogsMap.get(key);
      const base: YouthLog = existingLog
        ? {
            ...existingLog,
            date: selectedDate,
            id: generateLogId(youth.id, selectedDate),
          }
        : {
            id: generateLogId(youth.id, selectedDate),
            youth_id: youth.id,
            date: selectedDate,
            liturgy: false,
            meeting: false,
            communion: false,
            confession: false,
            behavior: "",
          };

      state[key] = {
        ...base,
        ...(userEdits[key] || {}),
      };
    });

    return state;
  }, [targetYouthList, dateLogsMap, selectedDate, userEdits]);

  const filteredYouth = useMemo(() => {
    if (!searchQuery.trim()) return targetYouthList;
    const q = searchQuery.toLowerCase().trim();
    return targetYouthList.filter((y) => {
      return (
        y.name.toLowerCase().includes(q) || (y.phone && y.phone.includes(q))
      );
    });
  }, [targetYouthList, searchQuery]);

  const handleToggle = (
    youthId: string | number,
    field: "liturgy" | "meeting" | "communion" | "confession",
  ) => {
    const key = String(youthId);
    const currentValue = attendanceState[key]?.[field] ?? false;
    setUserEdits((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: !currentValue,
      },
    }));
  };

  const handleBehaviorChange = (youthId: string | number, text: string) => {
    const key = String(youthId);
    setUserEdits((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        behavior: text,
      },
    }));
  };

  const handleSaveAll = async () => {
    try {
      const logsToSave: YouthLog[] = Object.values(attendanceState);
      if (logsToSave.length === 0) {
        Alert.alert("تنبيه", "لا توجد بيانات حضور للحفظ.");
        return;
      }

      const result = await offlineAttendanceMutation.mutateAsync({
        date: selectedDate,
        logs: logsToSave,
      });
      setUserEdits({});

      if (result.offlineQueued) {
        Alert.alert(
          "تم الحفظ في وضع عدم الاتصال",
          "تم تسجيل الحضور محلياً بنجاح، وسيتم مزامنة البيانات تلقائياً بمجرد توفر اتصال بالإنترنت."
        );
      } else {
        Alert.alert("نجاح", STRINGS.attendanceSavedSuccess);
      }
    } catch (error) {
      console.error("[AttendanceLogScreen] Save error:", error);
      Alert.alert("خطأ", "حدث خطأ أثناء حفظ سجل الحضور، يرجى إعادة المحاولة.");
    }
  };

  const isLoading = isAllYouthLoading || isLogsLoading;

  const renderYouthAttendanceRow = ({ item }: { item: YouthRecord }) => {
    const key = String(item.id);
    const youthInfo = youthMap[key] || item;
    const log = attendanceState[key] || {
      id: generateLogId(item.id, selectedDate),
      youth_id: item.id,
      date: selectedDate,
      liturgy: false,
      meeting: false,
      communion: false,
      confession: false,
      behavior: "",
    };

    return (
      <AppCard style={styles.card}>
        <View style={styles.rowHeader}>
          <AppText weight="bold" size={16} color={COLORS.textPrimary}>
            {youthInfo.name}
          </AppText>
        </View>

        {/* Attendance Checkboxes / Switches */}
        <View style={styles.togglesGrid}>
          {/* Liturgy */}
          <View style={styles.toggleItem}>
            <AppText
              size={12}
              weight="semiBold"
              color={log.liturgy ? COLORS.primary : COLORS.textMuted}
            >
              قداس
            </AppText>
            <Switch
              value={!!log.liturgy}
              onValueChange={() => handleToggle(item.id, "liturgy")}
              trackColor={{
                false: COLORS.border,
                true: COLORS.primaryLight,
              }}
              thumbColor={log.liturgy ? COLORS.primary : "#f4f3f4"}
            />
          </View>

          {/* Meeting */}
          <View style={styles.toggleItem}>
            <AppText
              size={12}
              weight="semiBold"
              color={log.meeting ? COLORS.primary : COLORS.textMuted}
            >
              اجتماع
            </AppText>
            <Switch
              value={!!log.meeting}
              onValueChange={() => handleToggle(item.id, "meeting")}
              trackColor={{
                false: COLORS.border,
                true: COLORS.primaryLight,
              }}
              thumbColor={log.meeting ? COLORS.primary : "#f4f3f4"}
            />
          </View>

          {/* Communion */}
          <View style={styles.toggleItem}>
            <AppText
              size={12}
              weight="semiBold"
              color={log.communion ? COLORS.primary : COLORS.textMuted}
            >
              تناول
            </AppText>
            <Switch
              value={!!log.communion}
              onValueChange={() => handleToggle(item.id, "communion")}
              trackColor={{
                false: COLORS.border,
                true: COLORS.primaryLight,
              }}
              thumbColor={log.communion ? COLORS.primary : "#f4f3f4"}
            />
          </View>

          {/* Confession */}
          <View style={styles.toggleItem}>
            <AppText
              size={12}
              weight="semiBold"
              color={log.confession ? COLORS.primary : COLORS.textMuted}
            >
              اعتراف
            </AppText>
            <Switch
              value={!!log.confession}
              onValueChange={() => handleToggle(item.id, "confession")}
              trackColor={{
                false: COLORS.border,
                true: COLORS.primaryLight,
              }}
              thumbColor={log.confession ? COLORS.primary : "#f4f3f4"}
            />
          </View>
        </View>

        {/* Behavior Notes */}
        <View style={styles.behaviorRow}>
          <AppTextInput
            placeholder="ملاحظات وسلوك..."
            value={log.behavior || ""}
            onChangeText={(text) => handleBehaviorChange(item.id, text)}
            containerStyle={styles.behaviorInputContainer}
          />
        </View>
      </AppCard>
    );
  };

  if (!isOnline && targetYouthList.length === 0) {
    return (
      <OfflinePlaceholder
        title="لا يمكن فتح سجل الحضور بدون إنترنت"
        message="أنت غير متصل بالإنترنت ولم يتم تحميل قائمة المخدومين مسبقاً على هذا الجهاز. يرجى الاتصال بالإنترنت والضغط على إعادة المحاولة."
      />
    );
  }

  if (isLoading && targetYouthList.length === 0) {
    return <AppLoader fullScreen message="جاري تجهيز سجل الحضور..." />;
  }

  return (
    <View style={styles.container}>
      {/* Date Header & Selector */}
      <View style={styles.dateBar}>
        <AppDatePicker
          variant="compact"
          value={selectedDate}
          onChange={setSelectedDate}
        />

        <AppButton
          title={STRINGS.saveAttendance}
          size="small"
          variant="primary"
          loading={offlineAttendanceMutation.isPending}
          onPress={handleSaveAll}
          icon={<Ionicons name="save" size={16} color={COLORS.textLight} />}
        />
      </View>

      {/* Offline / Pending Sync Status Banner */}
      <OfflineBanner />

      {/* Search Section */}
      <View style={styles.searchSection}>
        <AppTextInput
          placeholder="ابحث في قائمة الحضور..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          containerStyle={styles.searchContainer}
          rightIcon={
            <Ionicons name="search" size={20} color={COLORS.textMuted} />
          }
        />
      </View>

      {/* Youth Attendance Rows */}
      <FlatList
        data={filteredYouth}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderYouthAttendanceRow}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons
              name="people-outline"
              size={48}
              color={COLORS.textMuted}
            />
            <AppText
              size={15}
              color={COLORS.textMuted}
              style={styles.emptyText}
            >
              لا يوجد مخدومين مسجلين
            </AppText>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  dateBar: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  syncBanner: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  syncBannerOffline: {
    backgroundColor: "#FEF3C7", // warm amber background
  },
  syncBannerPending: {
    backgroundColor: COLORS.primaryBackground,
  },
  syncBannerText: {
    textAlign: "center",
  },
  searchSection: {
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  searchContainer: {
    marginBottom: 0,
  },
  listContent: {
    padding: 16,
    gap: 10,
    paddingBottom: 40,
  },
  card: {
    borderRadius: 16,
    padding: 14,
  },
  rowHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  togglesGrid: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    backgroundColor: COLORS.background,
    padding: 10,
    borderRadius: 12,
    marginBottom: 8,
  },
  toggleItem: {
    alignItems: "center",
    gap: 4,
  },
  behaviorRow: {
    width: "100%",
  },
  behaviorInputContainer: {
    marginBottom: 0,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
  },
  emptyText: {
    marginTop: 12,
  },
});
