import React, { useState, useMemo } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Switch,
  Platform,
  Alert,
} from "react-native";
import DateTimePicker, {
  DateTimePickerChangeEvent,
} from "@react-native-community/datetimepicker";
import { useYouthList } from "@/hooks/useYouthList";
import {
  useAttendanceByDate,
  useBatchUpsertAttendance,
} from "@/hooks/useAttendanceByDate";
import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppTextInput } from "@/components/AppTextInput";
import { AppButton } from "@/components/AppButton";
import { AppLoader } from "@/components/AppLoader";
import { COLORS } from "@/constants/colors";
import { STRINGS } from "@/constants/strings";
import { toISODateString } from "@/utils/date";
import { generateLogId } from "@/utils/general";
import { YouthRecord, YouthLog } from "@/types";
import { Ionicons } from "@expo/vector-icons";

export const AttendanceLogScreen: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState<string>(
    toISODateString(new Date()),
  );
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // User edits map: tracks local modifications before saving
  const [userEdits, setUserEdits] = useState<Record<string, Partial<YouthLog>>>(
    {},
  );

  const { data: allYouth, isLoading: isAllYouthLoading } = useYouthList();
  const targetYouthList: YouthRecord[] = useMemo(
    () => allYouth || [],
    [allYouth],
  );

  // Query existing logs for the selected date
  const { data: dateLogs, isLoading: isLogsLoading } =
    useAttendanceByDate(selectedDate);
  const batchUpsertMutation = useBatchUpsertAttendance();

  // Reset user edits if selected date changes
  const [prevDate, setPrevDate] = useState(selectedDate);
  if (prevDate !== selectedDate) {
    setPrevDate(selectedDate);
    setUserEdits({});
  }

  // Derive complete attendance map combining server logs, defaults, and local edits during render
  const attendanceState: Record<string, YouthLog> = useMemo(() => {
    const state: Record<string, YouthLog> = {};

    targetYouthList.forEach((youth) => {
      const key = String(youth.id);
      const existingLog = dateLogs?.find(
        (l) => String(l.youth_id) === key,
      );
      const base: YouthLog = existingLog
        ? { ...existingLog }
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
  }, [targetYouthList, dateLogs, selectedDate, userEdits]);

  const filteredYouth = useMemo(() => {
    return targetYouthList.filter((y) => {
      const q = searchQuery.toLowerCase();
      return (
        y.name.toLowerCase().includes(q) || (y.phone && y.phone.includes(q))
      );
    });
  }, [targetYouthList, searchQuery]);

  const onDateChange = (_: DateTimePickerChangeEvent, newDate: Date) => {
    setShowDatePicker(Platform.OS === "ios");
    if (newDate) {
      setSelectedDate(toISODateString(newDate));
    }
  };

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

      await batchUpsertMutation.mutateAsync(logsToSave);
      setUserEdits({});
      Alert.alert("نجاح", STRINGS.attendanceSavedSuccess);
    } catch (error) {
      console.error("[AttendanceLogScreen] Save error:", error);
      Alert.alert("خطأ", "حدث خطأ أثناء حفظ سجل الحضور، يرجى إعادة المحاولة.");
    }
  };

  const isLoading = isAllYouthLoading || isLogsLoading;

  const renderYouthAttendanceRow = ({ item }: { item: YouthRecord }) => {
    const key = String(item.id);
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
            {item.name}
          </AppText>
        </View>

        {/* Attendance Checkboxes / Switches */}
        <View style={styles.togglesGrid}>
          {/* Liturgy */}
          <View style={styles.toggleItem}>
            <AppText
              size={12}
              weight="semiBold"
              color={log.liturgy ? COLORS.primary : COLORS.textSecondary}
            >
              {STRINGS.liturgyLabel}
            </AppText>
            <Switch
              value={log.liturgy}
              onValueChange={() => handleToggle(item.id, "liturgy")}
              trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
              thumbColor={log.liturgy ? COLORS.primary : "#f4f3f4"}
            />
          </View>

          {/* Meeting */}
          <View style={styles.toggleItem}>
            <AppText
              size={12}
              weight="semiBold"
              color={log.meeting ? COLORS.primary : COLORS.textSecondary}
            >
              {STRINGS.meetingLabel}
            </AppText>
            <Switch
              value={log.meeting}
              onValueChange={() => handleToggle(item.id, "meeting")}
              trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
              thumbColor={log.meeting ? COLORS.primary : "#f4f3f4"}
            />
          </View>

          {/* Communion */}
          <View style={styles.toggleItem}>
            <AppText
              size={12}
              weight="semiBold"
              color={log.communion ? COLORS.danger : COLORS.textSecondary}
            >
              {STRINGS.communionLabel}
            </AppText>
            <Switch
              value={log.communion}
              onValueChange={() => handleToggle(item.id, "communion")}
              trackColor={{ false: COLORS.border, true: COLORS.dangerLight }}
              thumbColor={log.communion ? COLORS.danger : "#f4f3f4"}
            />
          </View>

          {/* Confession */}
          <View style={styles.toggleItem}>
            <AppText
              size={12}
              weight="semiBold"
              color={log.confession ? COLORS.success : COLORS.textSecondary}
            >
              {STRINGS.confessionLabel}
            </AppText>
            <Switch
              value={log.confession}
              onValueChange={() => handleToggle(item.id, "confession")}
              trackColor={{ false: COLORS.border, true: COLORS.successLight }}
              thumbColor={log.confession ? COLORS.success : "#f4f3f4"}
            />
          </View>
        </View>

        {/* Behavior inline input */}
        <View style={styles.behaviorRow}>
          <AppTextInput
            placeholder={STRINGS.behaviorPlaceholder}
            value={log.behavior || ""}
            onChangeText={(text) => handleBehaviorChange(item.id, text)}
            containerStyle={styles.behaviorInputContainer}
            rightIcon={
              <Ionicons
                name="create-outline"
                size={16}
                color={COLORS.textMuted}
              />
            }
          />
        </View>
      </AppCard>
    );
  };

  if (isLoading && targetYouthList.length === 0) {
    return <AppLoader fullScreen message="جاري تجهيز سجل الحضور..." />;
  }

  return (
    <View style={styles.container}>
      {/* Date Header & Selector */}
      <View style={styles.dateBar}>
        <TouchableOpacity
          style={styles.dateSelector}
          onPress={() => setShowDatePicker(true)}
        >
          <Ionicons name="calendar" size={20} color={COLORS.primary} />
          <AppText weight="bold" size={16} color={COLORS.primary}>
            {selectedDate}
          </AppText>
          <Ionicons name="chevron-down" size={16} color={COLORS.primary} />
        </TouchableOpacity>

        {showDatePicker ? (
          <DateTimePicker
            value={new Date(selectedDate)}
            mode="date"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onValueChange={onDateChange}
          />
        ) : null}

        <AppButton
          title={STRINGS.saveAttendance}
          size="small"
          variant="primary"
          loading={batchUpsertMutation.isPending}
          onPress={handleSaveAll}
          icon={<Ionicons name="save" size={16} color={COLORS.textLight} />}
        />
      </View>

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
              name="clipboard-outline"
              size={60}
              color={COLORS.borderDark}
            />
            <AppText
              size={15}
              color={COLORS.textSecondary}
              style={styles.emptyText}
            >
              {STRINGS.noYouthToLog}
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
  dateSelector: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.primaryBackground,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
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
  phoneLtr: {
    writingDirection: "ltr",
    marginTop: 2,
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
