import React, { useState } from "react";
import {
  View,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Platform,
  ViewStyle,
} from "react-native";
import DateTimePicker, {
  DateTimePickerAndroid,
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "@/constants/colors";
import { AppText } from "./AppText";
import {
  parseLocalDate,
  toISODateString,
  formatArabicDate,
} from "@/utils/date";

export interface AppDatePickerProps {
  value?: string;
  onChange: (dateStr: string) => void;
  label?: string;
  placeholder?: string;
  error?: string;
  maximumDate?: Date;
  minimumDate?: Date;
  variant?: "input" | "compact";
  displayFormat?: "arabic" | "iso";
  containerStyle?: ViewStyle;
  disabled?: boolean;
}

export const AppDatePicker: React.FC<AppDatePickerProps> = ({
  value,
  onChange,
  label,
  placeholder = "اختر التاريخ...",
  error,
  maximumDate,
  minimumDate,
  variant = "input",
  displayFormat = "arabic",
  containerStyle,
  disabled = false,
}) => {
  const [isIosModalVisible, setIsIosModalVisible] = useState(false);
  const [tempDate, setTempDate] = useState<Date>(() =>
    value ? parseLocalDate(value) : new Date(),
  );

  const currentDateObj = value ? parseLocalDate(value) : undefined;

  const displayString = React.useMemo(() => {
    if (!value) return "";
    if (displayFormat === "iso") {
      return toISODateString(currentDateObj);
    }
    return formatArabicDate(value);
  }, [value, displayFormat, currentDateObj]);

  const openDatePicker = () => {
    if (disabled) return;

    const initialDate = value ? parseLocalDate(value) : new Date();

    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: initialDate,
        mode: "date",
        is24Hour: true,
        maximumDate,
        minimumDate,
        onChange: (event: DateTimePickerEvent, selectedDate?: Date) => {
          if (event.type === "set" && selectedDate) {
            onChange(toISODateString(selectedDate));
          }
        },
      });
    } else {
      // iOS
      setTempDate(initialDate);
      setIsIosModalVisible(true);
    }
  };

  const handleIosConfirm = () => {
    setIsIosModalVisible(false);
    onChange(toISODateString(tempDate));
  };

  const handleIosCancel = () => {
    setIsIosModalVisible(false);
  };

  const hasError = !!error;

  return (
    <View
      style={[variant === "input" ? styles.wrapper : undefined, containerStyle]}
    >
      {label && variant === "input" ? (
        <AppText
          weight="semiBold"
          size={14}
          color={COLORS.textSecondary}
          style={styles.label}
        >
          {label}
        </AppText>
      ) : null}

      {variant === "compact" ? (
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={openDatePicker}
          disabled={disabled}
          style={[styles.compactButton, disabled && styles.disabled]}
        >
          <Ionicons name="calendar" size={18} color={COLORS.primary} />
          <AppText weight="bold" size={15} color={COLORS.primary}>
            {value ? toISODateString(currentDateObj) : placeholder}
          </AppText>
          <Ionicons name="chevron-down" size={15} color={COLORS.primary} />
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={openDatePicker}
          disabled={disabled}
          style={[
            styles.inputContainer,
            hasError && styles.inputContainerError,
            disabled && styles.disabled,
          ]}
        >
          <Ionicons
            name="calendar-outline"
            size={20}
            color={value ? COLORS.primary : COLORS.textMuted}
          />
          <View style={styles.textWrap}>
            {value ? (
              <AppText size={15} color={COLORS.textPrimary} weight="semiBold">
                {displayString}
              </AppText>
            ) : (
              <AppText size={15} color={COLORS.textMuted}>
                {placeholder}
              </AppText>
            )}
          </View>
          <Ionicons
            name="chevron-down"
            size={18}
            color={COLORS.textSecondary}
          />
        </TouchableOpacity>
      )}

      {hasError && variant === "input" ? (
        <AppText size={12} color={COLORS.danger} style={styles.errorText}>
          {error}
        </AppText>
      ) : null}

      {/* iOS Modal Bottom Sheet */}
      {Platform.OS === "ios" && (
        <Modal
          visible={isIosModalVisible}
          transparent
          animationType="fade"
          onRequestClose={handleIosCancel}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <TouchableOpacity
                  onPress={handleIosCancel}
                  style={styles.modalHeaderBtn}
                >
                  <AppText
                    size={15}
                    color={COLORS.textSecondary}
                    weight="semiBold"
                  >
                    إلغاء
                  </AppText>
                </TouchableOpacity>
                <AppText size={16} weight="bold" color={COLORS.textPrimary}>
                  {label || "اختيار التاريخ"}
                </AppText>
                <TouchableOpacity
                  onPress={handleIosConfirm}
                  style={styles.modalHeaderBtn}
                >
                  <AppText size={15} color={COLORS.primary} weight="bold">
                    تم
                  </AppText>
                </TouchableOpacity>
              </View>

              <View style={styles.pickerWrap}>
                <DateTimePicker
                  value={tempDate}
                  mode="date"
                  display="spinner"
                  textColor="#000000"
                  themeVariant="light"
                  maximumDate={maximumDate}
                  minimumDate={minimumDate}
                  onValueChange={(_, date) => {
                    if (date) setTempDate(date);
                  }}
                />
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
    width: "100%",
  },
  label: {
    marginBottom: 6,
    textAlign: "right",
  },
  inputContainer: {
    flexDirection: "row-reverse",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    minHeight: 52,
    gap: 10,
  },
  inputContainerError: {
    borderColor: COLORS.danger,
    backgroundColor: COLORS.dangerLight + "20",
  },
  textWrap: {
    flex: 1,
    alignItems: "flex-end",
  },
  compactButton: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.primary + "30",
  },
  errorText: {
    marginTop: 4,
    textAlign: "right",
  },
  disabled: {
    opacity: 0.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 28,
  },
  modalHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  modalHeaderBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  pickerWrap: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    paddingVertical: 12,
  },
});
