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
  DateTimePickerChangeEvent,
} from "@react-native-community/datetimepicker";
import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppTextInput } from "@/components/AppTextInput";
import { AppButton } from "@/components/AppButton";
import { COLORS } from "@/constants/colors";
import { STRINGS } from "@/constants/strings";
import { YouthRecord, VisitType } from "@/types";
import { useAddVisit } from "@/hooks/useVisits";
import { toISODateString } from "@/utils/date";
import { normalizeArabic, generateVisitId } from "@/utils/general";
import { Ionicons } from "@expo/vector-icons";

interface AddVisitModalProps {
  visible: boolean;
  onClose: () => void;
  visitType: VisitType;
  servantId: string | number;
  myYouth: YouthRecord[];
}

export const AddVisitModal: React.FC<AddVisitModalProps> = ({
  visible,
  onClose,
  visitType,
  servantId,
  myYouth,
}) => {
  const addVisitMutation = useAddVisit();

  const [selectedYouthId, setSelectedYouthId] = useState<string | number>("");
  const [visitDate, setVisitDate] = useState<string>("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [visitNotes, setVisitNotes] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Reset state whenever modal is opened
  const [prevVisible, setPrevVisible] = useState(visible);
  if (prevVisible !== visible) {
    setPrevVisible(visible);
    if (visible) {
      setSelectedYouthId("");
      setVisitDate("");
      setShowDatePicker(false);
      setVisitNotes("");
      setIsDropdownOpen(false);
      setSearchQuery("");
    }
  }

  // Selected youth object
  const selectedYouth = useMemo(() => {
    return myYouth.find((y) => String(y.id) === String(selectedYouthId));
  }, [myYouth, selectedYouthId]);

  // Filter youth based on search query (Arabic normalization)
  const filteredYouth = useMemo(() => {
    if (!searchQuery.trim()) return myYouth;
    const normalizedQuery = normalizeArabic(searchQuery);
    return myYouth.filter((y) =>
      normalizeArabic(y.name).includes(normalizedQuery),
    );
  }, [myYouth, searchQuery]);

  const handleSelectYouth = (youthId: string | number) => {
    setSelectedYouthId(youthId);
    setIsDropdownOpen(false);
    setSearchQuery("");
  };

  const onDateChange = (_: DateTimePickerChangeEvent, selected?: Date) => {
    setShowDatePicker(Platform.OS === "ios");
    if (selected) {
      setVisitDate(toISODateString(selected));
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
            {visitType === "home"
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

              {/* Dropdown Menu with Search */}
              {isDropdownOpen && (
                <View style={styles.dropdownMenu}>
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
                      placeholder="بحث بالاسم..."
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
                              {youth.grade ? (
                                <AppText size={11} color={COLORS.textSecondary}>
                                  {youth.grade}
                                </AppText>
                              ) : null}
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
              onPress={() => setShowDatePicker(true)}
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

            {showDatePicker && (
              <DateTimePicker
                value={visitDate ? new Date(visitDate) : new Date()}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                maximumDate={new Date()}
                onValueChange={onDateChange}
              />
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
              title={STRINGS.saveVisit}
              variant="primary"
              size="medium"
              loading={addVisitMutation.isPending}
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
    maxHeight: 150,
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
});
