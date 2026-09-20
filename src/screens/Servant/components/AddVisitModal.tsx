import React, { useState, useMemo } from "react";
import {
  View,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  TextInput,
} from "react-native";
import DateTimePicker, {
  DateTimePickerAndroid,
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppTextInput } from "@/components/AppTextInput";
import { AppButton } from "@/components/AppButton";
import { COLORS } from "@/constants/colors";
import { STRINGS } from "@/constants/strings";
import { YouthRecord, VisitType, VisitRecord } from "@/types";
import { useAddVisit, useUpdateVisit } from "@/hooks/useVisits";
import { useYouthList } from "@/hooks/useYouthList";
import { toISODateString } from "@/utils/date";
import { normalizeArabic, generateVisitId } from "@/utils/general";
import { Ionicons } from "@expo/vector-icons";

interface AddVisitModalProps {
  visible: boolean;
  onClose: () => void;
  visitType: VisitType;
  servantId: string | number;
  myYouth: YouthRecord[];
  initialVisit?: VisitRecord | null;
}

export const AddVisitModal: React.FC<AddVisitModalProps> = ({
  visible,
  onClose,
  visitType,
  servantId,
  myYouth,
  initialVisit,
}) => {
  const addVisitMutation = useAddVisit();
  const updateVisitMutation = useUpdateVisit();
  const { data: allYouthList = [] } = useYouthList();

  const [selectedYouthId, setSelectedYouthId] = useState<string | number>("");
  const [visitDate, setVisitDate] = useState<string>("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [visitNotes, setVisitNotes] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchScope, setSearchScope] = useState<"myGroup" | "all">("myGroup");

  // Reset or pre-fill state whenever modal visibility or initialVisit changes
  const [prevVisible, setPrevVisible] = useState(visible);
  const [prevInitialVisitId, setPrevInitialVisitId] = useState<string | null>(null);

  const currentInitialVisitId = initialVisit?.id || null;
  if (prevVisible !== visible || prevInitialVisitId !== currentInitialVisitId) {
    setPrevVisible(visible);
    setPrevInitialVisitId(currentInitialVisitId);
    if (visible) {
      if (initialVisit) {
        setSelectedYouthId(initialVisit.youth_id);
        setVisitDate(initialVisit.date);
        setVisitNotes(initialVisit.notes || "");
        const inMyGroup = myYouth.some(
          (y) => String(y.id) === String(initialVisit.youth_id),
        );
        setSearchScope(inMyGroup ? "myGroup" : "all");
      } else {
        setSelectedYouthId("");
        setVisitDate("");
        setVisitNotes("");
        setSearchScope("myGroup");
      }
      setShowDatePicker(false);
      setIsDropdownOpen(false);
      setSearchQuery("");
    }
  }

  // Selected youth object - looks in myYouth or allYouthList
  const selectedYouth = useMemo(() => {
    return (
      myYouth.find((y) => String(y.id) === String(selectedYouthId)) ||
      allYouthList.find((y) => String(y.id) === String(selectedYouthId))
    );
  }, [myYouth, allYouthList, selectedYouthId]);

  // Base list depending on searchScope
  const activeYouthList = useMemo(() => {
    return searchScope === "all" ? allYouthList : myYouth;
  }, [searchScope, allYouthList, myYouth]);

  // Filter youth based on search query (Arabic normalization)
  const filteredYouth = useMemo(() => {
    if (!searchQuery.trim()) return activeYouthList;
    const normalizedQuery = normalizeArabic(searchQuery);
    return activeYouthList.filter((y) =>
      normalizeArabic(y.name).includes(normalizedQuery),
    );
  }, [activeYouthList, searchQuery]);

  const handleSelectYouth = (youthId: string | number) => {
    setSelectedYouthId(youthId);
    setIsDropdownOpen(false);
    setSearchQuery("");
  };

  const handleOpenDatePicker = () => {
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: visitDate ? new Date(visitDate) : new Date(),
        onChange: (event: DateTimePickerEvent, selected?: Date) => {
          if (event.type === "set" && selected) {
            setVisitDate(toISODateString(selected));
          }
        },
        mode: "date",
        maximumDate: new Date(),
      });
    } else {
      setShowDatePicker((prev) => !prev);
    }
  };

  const handleSaveVisit = async () => {
    if (!selectedYouthId) {
      Alert.alert("تنبيه", "يرجى اختيار المخدوم من القائمة");
      return;
    }
    if (!visitDate) {
      Alert.alert("تنبيه", "يرجى تحديد تاريخ الافتقاد");
      return;
    }
    if (!visitNotes.trim()) {
      Alert.alert("تنبيه", "يرجى كتابة ملاحظات وتفاصيل الافتقاد");
      return;
    }

    try {
      if (initialVisit) {
        await updateVisitMutation.mutateAsync({
          ...initialVisit,
          youth_id: selectedYouthId,
          servant_id: servantId,
          type: visitType,
          date: visitDate,
          notes: visitNotes.trim(),
        });
        onClose();
        Alert.alert("نجاح", "تم تحديث بيانات الافتقاد بنجاح!");
      } else {
        await addVisitMutation.mutateAsync({
          id: generateVisitId(selectedYouthId, visitType, visitDate),
          youth_id: selectedYouthId,
          servant_id: servantId,
          type: visitType,
          date: visitDate,
          notes: visitNotes.trim(),
        });
        onClose();
        Alert.alert("نجاح", "تم تسجيل الافتقاد بنجاح!");
      }
    } catch (error) {
      console.error("[AddVisitModal] Save visit error:", error);
      Alert.alert("خطأ", "حدث خطأ أثناء حفظ الافتقاد، يرجى المحاولة مرة أخرى.");
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.modalOverlay}
      >
        <AppCard style={styles.modalCard}>
          {/* Header */}
          <AppText
            weight="bold"
            size={18}
            color={COLORS.primary}
            align="center"
            style={styles.modalTitle}
          >
            {initialVisit
              ? visitType === "home"
                ? "تعديل زيارة منزلية"
                : "تعديل افتقاد تليفوني"
              : visitType === "home"
                ? "تسجيل زيارة منزلية"
                : "تسجيل افتقاد تليفوني"}
          </AppText>

          {/* Scrollable Form Body to prevent overflows */}
          <ScrollView
            style={styles.modalScrollBody}
            contentContainerStyle={styles.modalScrollContent}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* 1. Select Youth Section */}
            <AppText
              weight="semiBold"
              size={13}
              color={COLORS.textSecondary}
              style={styles.fieldLabel}
            >
              {STRINGS.visitYouthSelect}:
            </AppText>

            <View style={styles.dropdownContainer}>
              <TouchableOpacity
                activeOpacity={0.7}
                style={[
                  styles.selectorButton,
                  isDropdownOpen && styles.selectorButtonActive,
                ]}
                onPress={() => setIsDropdownOpen((prev) => !prev)}
              >
                <Ionicons
                  name="person-outline"
                  size={18}
                  color={selectedYouth ? COLORS.primary : COLORS.textMuted}
                />

                <View style={styles.selectorTextWrap}>
                  {selectedYouth ? (
                    <View style={styles.selectedYouthRow}>
                      <AppText
                        weight="bold"
                        size={14}
                        color={COLORS.textPrimary}
                      >
                        {selectedYouth.name}
                      </AppText>
                      {selectedYouth.grade ? (
                        <View style={styles.gradeBadge}>
                          <AppText size={11} color={COLORS.primary}>
                            {selectedYouth.grade}
                          </AppText>
                        </View>
                      ) : null}
                      {selectedYouth.servant_name &&
                      String(selectedYouth.servant_id) !== String(servantId) ? (
                        <View style={styles.servantBadge}>
                          <AppText size={10} color={COLORS.textSecondary}>
                            {`خادم: ${selectedYouth.servant_name}`}
                          </AppText>
                        </View>
                      ) : null}
                    </View>
                  ) : (
                    <AppText size={14} color={COLORS.textMuted}>
                      اختر المخدوم من القائمة...
                    </AppText>
                  )}
                </View>

                <Ionicons
                  name={isDropdownOpen ? "chevron-up" : "chevron-down"}
                  size={18}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>

              {/* Dropdown Menu with Scope Tabs & Search */}
              {isDropdownOpen && (
                <View style={styles.dropdownMenu}>
                  {/* Scope Tabs: My Group vs All Youth */}
                  <View style={styles.scopeTabs}>
                    <TouchableOpacity
                      style={[
                        styles.scopeTab,
                        searchScope === "myGroup" && styles.scopeTabActive,
                      ]}
                      onPress={() => setSearchScope("myGroup")}
                    >
                      <AppText
                        size={12}
                        weight={searchScope === "myGroup" ? "bold" : "regular"}
                        color={
                          searchScope === "myGroup"
                            ? COLORS.primary
                            : COLORS.textSecondary
                        }
                      >
                        مجموعتي ({myYouth.length})
                      </AppText>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.scopeTab,
                        searchScope === "all" && styles.scopeTabActive,
                      ]}
                      onPress={() => setSearchScope("all")}
                    >
                      <AppText
                        size={12}
                        weight={searchScope === "all" ? "bold" : "regular"}
                        color={
                          searchScope === "all"
                            ? COLORS.primary
                            : COLORS.textSecondary
                        }
                      >
                        كل المخدومين ({allYouthList.length})
                      </AppText>
                    </TouchableOpacity>
                  </View>

                  {/* Search Bar */}
                  <View style={styles.searchBar}>
                    <Ionicons
                      name="search-outline"
                      size={16}
                      color={COLORS.textMuted}
                      style={styles.searchIcon}
                    />
                    <TextInput
                      style={styles.searchInput}
                      placeholder={
                        searchScope === "all"
                          ? "بحث في كل المخدومين بالاسم..."
                          : "بحث في مجموعتي بالاسم..."
                      }
                      placeholderTextColor={COLORS.textMuted}
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      autoFocus
                    />
                    {searchQuery.length > 0 && (
                      <TouchableOpacity
                        onPress={() => setSearchQuery("")}
                        style={styles.clearSearchBtn}
                      >
                        <Ionicons
                          name="close-circle"
                          size={16}
                          color={COLORS.textMuted}
                        />
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* Filtered Youth List */}
                  <ScrollView
                    style={styles.dropdownList}
                    nestedScrollEnabled
                    keyboardShouldPersistTaps="handled"
                  >
                    {filteredYouth.length === 0 ? (
                      <View style={styles.emptyListWrap}>
                        <AppText
                          size={13}
                          color={COLORS.textMuted}
                          align="center"
                        >
                          لا توجد نتائج مطابقة
                        </AppText>
                      </View>
                    ) : (
                      filteredYouth.map((youth) => {
                        const isSelected =
                          String(youth.id) === String(selectedYouthId);
                        return (
                          <TouchableOpacity
                            key={youth.id}
                            style={[
                              styles.dropdownItem,
                              isSelected && styles.dropdownItemSelected,
                            ]}
                            onPress={() => handleSelectYouth(youth.id)}
                          >
                            {isSelected ? (
                              <Ionicons
                                name="checkmark-circle"
                                size={18}
                                color={COLORS.primary}
                              />
                            ) : (
                              <View style={styles.radioPlaceholder} />
                            )}

                            <View style={styles.dropdownItemInfo}>
                              <AppText
                                weight={isSelected ? "bold" : "regular"}
                                size={14}
                                color={
                                  isSelected
                                    ? COLORS.primary
                                    : COLORS.textPrimary
                                }
                              >
                                {youth.name}
                              </AppText>
                              <View style={styles.dropdownItemSubRow}>
                                {youth.grade ? (
                                  <AppText
                                    size={11}
                                    color={COLORS.textSecondary}
                                  >
                                    {youth.grade}
                                  </AppText>
                                ) : null}
                                {searchScope === "all" && youth.servant_name ? (
                                  <AppText size={11} color={COLORS.primary}>
                                    {` • خادم: ${youth.servant_name}`}
                                  </AppText>
                                ) : null}
                              </View>
                            </View>
                          </TouchableOpacity>
                        );
                      })
                    )}
                  </ScrollView>
                </View>
              )}
            </View>

            {/* 2. Date Selector Section */}
            <AppText
              weight="semiBold"
              size={13}
              color={COLORS.textSecondary}
              style={styles.fieldLabel}
            >
              تاريخ الافتقاد:
            </AppText>

            <TouchableOpacity
              activeOpacity={0.7}
              style={styles.selectorButton}
              onPress={handleOpenDatePicker}
            >
              <Ionicons
                name="calendar-outline"
                size={18}
                color={visitDate ? COLORS.primary : COLORS.textMuted}
              />
              <View style={styles.selectorTextWrap}>
                {visitDate ? (
                  <AppText weight="bold" size={14} color={COLORS.textPrimary}>
                    {visitDate}
                  </AppText>
                ) : (
                  <AppText size={14} color={COLORS.textMuted}>
                    اختر تاريخ الافتقاد...
                  </AppText>
                )}
              </View>
              <Ionicons
                name="chevron-down"
                size={18}
                color={COLORS.textSecondary}
              />
            </TouchableOpacity>

            {showDatePicker && Platform.OS === "ios" && (
              <View style={styles.iosDatePickerCard}>
                <View style={styles.iosDatePickerHeader}>
                  <TouchableOpacity
                    onPress={() => setShowDatePicker(false)}
                    style={styles.datePickerBtn}
                  >
                    <AppText size={13} color={COLORS.danger} weight="bold">
                      إلغاء
                    </AppText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      if (!visitDate) {
                        setVisitDate(toISODateString(new Date()));
                      }
                      setShowDatePicker(false);
                    }}
                    style={styles.datePickerBtn}
                  >
                    <AppText size={13} color={COLORS.primary} weight="bold">
                      تم
                    </AppText>
                  </TouchableOpacity>
                </View>
                <DateTimePicker
                  value={visitDate ? new Date(visitDate) : new Date()}
                  mode="date"
                  display="spinner"
                  themeVariant="light"
                  textColor="#000000"
                  maximumDate={new Date()}
                  onChange={(_, selected) => {
                    if (selected) {
                      setVisitDate(toISODateString(selected));
                    }
                  }}
                  style={styles.iosPicker}
                />
              </View>
            )}

            {/* 3. Visit Notes Section */}
            <View style={styles.notesWrap}>
              <AppTextInput
                label={STRINGS.visitNotesLabel}
                placeholder={STRINGS.visitNotesPlaceholder}
                value={visitNotes}
                onChangeText={setVisitNotes}
                multiline
                numberOfLines={3}
                style={styles.modalNotesInput}
              />
            </View>
          </ScrollView>

          {/* Sticky Actions Footer */}
          <View style={styles.modalActions}>
            <AppButton
              title={STRINGS.cancel}
              variant="outline"
              size="medium"
              onPress={onClose}
              style={styles.modalBtn}
            />
            <AppButton
              title={initialVisit ? "حفظ التعديلات" : STRINGS.saveVisit}
              variant="primary"
              size="medium"
              loading={addVisitMutation.isPending || updateVisitMutation.isPending}
              onPress={handleSaveVisit}
              style={styles.modalBtn}
            />
          </View>
        </AppCard>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    borderRadius: 20,
    padding: 20,
    maxHeight: "85%",
    display: "flex",
    flexDirection: "column",
  },
  modalTitle: {
    marginBottom: 14,
  },
  modalScrollBody: {
    flexGrow: 0,
  },
  modalScrollContent: {
    paddingBottom: 8,
  },
  fieldLabel: {
    textAlign: "right",
    marginBottom: 6,
    marginTop: 10,
  },
  dropdownContainer: {
    marginBottom: 4,
  },
  selectorButton: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  selectorButtonActive: {
    borderColor: COLORS.primary,
  },
  selectorTextWrap: {
    flex: 1,
    alignItems: "flex-end",
  },
  selectedYouthRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
  },
  gradeBadge: {
    backgroundColor: COLORS.primaryBackground,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  servantBadge: {
    backgroundColor: COLORS.background,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dropdownMenu: {
    marginTop: 6,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  scopeTabs: {
    flexDirection: "row-reverse",
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    padding: 4,
    gap: 6,
  },
  scopeTab: {
    flex: 1,
    paddingVertical: 6,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  },
  scopeTabActive: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.primaryLight + "40",
  },
  searchBar: {
    flexDirection: "row-reverse",
    alignItems: "center",
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
  },
  searchIcon: {
    marginLeft: 4,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textPrimary,
    textAlign: "right",
    paddingVertical: 2,
  },
  clearSearchBtn: {
    padding: 4,
  },
  dropdownList: {
    maxHeight: 180,
  },
  dropdownItem: {
    flexDirection: "row-reverse",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 10,
  },
  dropdownItemSelected: {
    backgroundColor: COLORS.primaryBackground,
  },
  radioPlaceholder: {
    width: 18,
    height: 18,
  },
  dropdownItemInfo: {
    flex: 1,
    alignItems: "flex-end",
  },
  dropdownItemSubRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  emptyListWrap: {
    padding: 16,
  },
  notesWrap: {
    marginTop: 4,
  },
  modalNotesInput: {
    height: 80,
    textAlignVertical: "top",
  },
  modalActions: {
    flexDirection: "row-reverse",
    gap: 10,
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  modalBtn: {
    flex: 1,
  },
  iosDatePickerCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  iosDatePickerHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  datePickerBtn: {
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  iosPicker: {
    height: 180,
    width: "100%",
    backgroundColor: "#FFFFFF",
  },
});
