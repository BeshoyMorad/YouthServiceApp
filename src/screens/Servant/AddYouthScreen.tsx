import React, { useState } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import DateTimePicker, {
  DateTimePickerChangeEvent,
} from "@react-native-community/datetimepicker";
import { useRouter } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { useAddYouth } from "@/hooks/useAddYouth";
import { youthSchema, YouthFormValues } from "@/validations/youth";
import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppButton } from "@/components/AppButton";
import { AppTextInput } from "@/components/AppTextInput";
import { COLORS } from "@/constants/colors";
import { STRINGS } from "@/constants/strings";
import { toISODateString } from "@/utils/date";
import { Ionicons } from "@expo/vector-icons";

const GRADE_OPTIONS: YouthFormValues["grade"][] = [
  "أولى ثانوي",
  "تانية ثانوي",
  "تالتة ثانوي",
];

export const AddYouthScreen: React.FC = () => {
  const router = useRouter();
  const { user } = useAuth();
  const servantId = user?.id ?? "";
  const servantName = user?.name ?? "";

  const addYouthMutation = useAddYouth();

  const [selectedImageBase64, setSelectedImageBase64] = useState<string | null>(
    null,
  );
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isGradeDropdownOpen, setIsGradeDropdownOpen] = useState(false);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<YouthFormValues>({
    resolver: zodResolver(youthSchema),
    defaultValues: {
      name: "",
      address: "",
      phone: "",
      father_phone: "",
      mother_phone: "",
      birthdate: "2015-01-01",
      grade: "أولى ثانوي",
      gps_location: "",
      talent: "",
      notes: "",
      photo_url: "",
      servant_id: servantId,
      servant_name: servantName,
    },
  });

  const currentGps = watch("gps_location");
  const currentBirthdate = watch("birthdate");
  const currentGrade = watch("grade");

  // Photo Selection (Camera or Library)
  const handlePickPhoto = async () => {
    Alert.alert(STRINGS.choosePhotoTitle, STRINGS.choosePhotoSubtitle, [
      {
        text: STRINGS.camera,
        onPress: async () => {
          const { status } = await ImagePicker.requestCameraPermissionsAsync();
          if (status !== "granted") {
            Alert.alert("تنبيه", STRINGS.cameraPermissionDenied);
            return;
          }
          const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.5,
            base64: true,
          });
          if (!result.canceled && result.assets && result.assets.length > 0) {
            const asset = result.assets[0];
            setSelectedImageUri(asset.uri);
            if (asset.base64) {
              const base64Data = `data:image/jpeg;base64,${asset.base64}`;
              setSelectedImageBase64(base64Data);
              setValue("photo_url", base64Data);
            }
          }
        },
      },
      {
        text: STRINGS.gallery,
        onPress: async () => {
          const { status } =
            await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (status !== "granted") {
            Alert.alert("تنبيه", STRINGS.cameraPermissionDenied);
            return;
          }
          const result = await ImagePicker.launchImageLibraryAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.5,
            base64: true,
          });
          if (!result.canceled && result.assets && result.assets.length > 0) {
            const asset = result.assets[0];
            setSelectedImageUri(asset.uri);
            if (asset.base64) {
              const base64Data = `data:image/jpeg;base64,${asset.base64}`;
              setSelectedImageBase64(base64Data);
              setValue("photo_url", base64Data);
            }
          }
        },
      },
      { text: STRINGS.cancel, style: "cancel" },
    ]);
  };

  // GPS Location Acquisition
  const handleGetLocation = async () => {
    try {
      setIsLocating(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("تنبيه", STRINGS.locationPermissionDenied);
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const gpsCoords = `${location.coords.latitude.toFixed(6)},${location.coords.longitude.toFixed(6)}`;
      setValue("gps_location", gpsCoords);
      Alert.alert("تم بنجاح", `تم التقاط إحداثيات المنزل:\n${gpsCoords}`);
    } catch (error) {
      console.error("[AddYouthScreen] Location error:", error);
      Alert.alert("خطأ", "تعذر الحصول على الموقع الجغرافي. تأكد من تفعيل GPS.");
    } finally {
      setIsLocating(false);
    }
  };

  const onDateChange = (_: DateTimePickerChangeEvent, selectedDate?: Date) => {
    setShowDatePicker(Platform.OS === "ios");
    if (selectedDate) {
      setValue("birthdate", toISODateString(selectedDate));
    }
  };

  const onSubmit = async (values: YouthFormValues) => {
    try {
      await addYouthMutation.mutateAsync({
        id: `youth_${Date.now()}`,
        name: values.name,
        address: values.address,
        phone: values.phone,
        father_phone: values.father_phone || "",
        mother_phone: values.mother_phone || "",
        birthdate: values.birthdate,
        grade: values.grade,
        gps_location: values.gps_location || "",
        talent: values.talent || "",
        notes: values.notes || "",
        photo_url: selectedImageBase64 || values.photo_url || "",
        servant_id: servantId,
        servant_name: servantName,
      });

      Alert.alert("نجاح", STRINGS.youthSavedSuccess, [
        {
          text: "حسناً",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      console.error("[AddYouthScreen] Save failed:", error);
      Alert.alert(
        "خطأ",
        "حدث خطأ أثناء حفظ بيانات الشاب، يرجى إعادة المحاولة.",
      );
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.keyboardView}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
      >
        <AppCard style={styles.formCard}>
          {/* Photo Picker Section */}
          <View style={styles.photoContainer}>
            <TouchableOpacity style={styles.photoBox} onPress={handlePickPhoto}>
              {selectedImageUri ? (
                <Image
                  source={{ uri: selectedImageUri }}
                  style={styles.previewImage}
                />
              ) : (
                <View style={styles.photoPlaceholder}>
                  <Ionicons name="camera" size={32} color={COLORS.primary} />
                  <AppText
                    size={12}
                    color={COLORS.primary}
                    weight="semiBold"
                    style={styles.photoText}
                  >
                    {STRINGS.capturePhoto}
                  </AppText>
                </View>
              )}
            </TouchableOpacity>
            {selectedImageUri ? (
              <TouchableOpacity
                onPress={handlePickPhoto}
                style={styles.changePhotoBtn}
              >
                <AppText size={13} color={COLORS.primary} weight="semiBold">
                  {STRINGS.changePhoto}
                </AppText>
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Name */}
          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppTextInput
                label={STRINGS.nameLabel}
                placeholder={STRINGS.namePlaceholder}
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.name?.message}
                rightIcon={
                  <Ionicons
                    name="person-outline"
                    size={20}
                    color={COLORS.textMuted}
                  />
                }
              />
            )}
          />

          {/* Address */}
          <Controller
            control={control}
            name="address"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppTextInput
                label={STRINGS.addressLabel}
                placeholder={STRINGS.addressPlaceholder}
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.address?.message}
                rightIcon={
                  <Ionicons
                    name="home-outline"
                    size={20}
                    color={COLORS.textMuted}
                  />
                }
              />
            )}
          />

          {/* GPS Location Button */}
          <View style={styles.locationWrapper}>
            <AppButton
              title={
                isLocating ? "جاري التقاط الإحداثيات..." : STRINGS.getLocation
              }
              variant="outline"
              size="medium"
              loading={isLocating}
              onPress={handleGetLocation}
              icon={
                <Ionicons
                  name="navigate-outline"
                  size={20}
                  color={COLORS.primary}
                />
              }
            />
            {currentGps ? (
              <View style={styles.coordsBadge}>
                <Ionicons
                  name="checkmark-circle"
                  size={16}
                  color={COLORS.success}
                />
                <AppText size={12} color={COLORS.success} weight="semiBold">
                  GPS: {currentGps}
                </AppText>
              </View>
            ) : null}
          </View>

          {/* Youth Phone */}
          <Controller
            control={control}
            name="phone"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppTextInput
                label={STRINGS.youthPhoneLabel}
                placeholder="01xxxxxxxxx"
                keyboardType="phone-pad"
                maxLength={11}
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.phone?.message}
                rightIcon={
                  <Ionicons
                    name="call-outline"
                    size={20}
                    color={COLORS.textMuted}
                  />
                }
              />
            )}
          />

          {/* Father Phone */}
          <Controller
            control={control}
            name="father_phone"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppTextInput
                label={STRINGS.fatherPhoneLabel}
                placeholder="01xxxxxxxxx"
                keyboardType="phone-pad"
                maxLength={11}
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.father_phone?.message}
                rightIcon={
                  <Ionicons
                    name="call-outline"
                    size={20}
                    color={COLORS.textMuted}
                  />
                }
              />
            )}
          />

          {/* Mother Phone */}
          <Controller
            control={control}
            name="mother_phone"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppTextInput
                label={STRINGS.motherPhoneLabel}
                placeholder="01xxxxxxxxx"
                keyboardType="phone-pad"
                maxLength={11}
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.mother_phone?.message}
                rightIcon={
                  <Ionicons
                    name="call-outline"
                    size={20}
                    color={COLORS.textMuted}
                  />
                }
              />
            )}
          />

          {/* Birthdate Picker */}
          <View style={styles.datePickerSection}>
            <AppText
              weight="semiBold"
              size={14}
              color={COLORS.textSecondary}
              style={styles.dateLabel}
            >
              {STRINGS.birthdateLabel}
            </AppText>
            <TouchableOpacity
              style={styles.dateSelector}
              onPress={() => setShowDatePicker(true)}
            >
              <Ionicons
                name="calendar-outline"
                size={20}
                color={COLORS.primary}
              />
              <AppText size={15} color={COLORS.textPrimary} weight="bold">
                {currentBirthdate || "اختر تاريخ الميلاد"}
              </AppText>
            </TouchableOpacity>

            {showDatePicker ? (
              <DateTimePicker
                value={
                  currentBirthdate
                    ? new Date(currentBirthdate)
                    : new Date(2015, 0, 1)
                }
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onValueChange={onDateChange}
                maximumDate={new Date()}
              />
            ) : null}
          </View>

          {/* Grade Selection Dropdown */}
          <View style={styles.dropdownSection}>
            <AppText
              weight="semiBold"
              size={14}
              color={COLORS.textSecondary}
              style={styles.fieldLabel}
            >
              {STRINGS.gradeLabel} *
            </AppText>
            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.gradeSelector,
                isGradeDropdownOpen && styles.gradeSelectorActive,
              ]}
              onPress={() => setIsGradeDropdownOpen((prev) => !prev)}
            >
              <View style={styles.gradeSelectorContent}>
                <Ionicons
                  name="school-outline"
                  size={20}
                  color={COLORS.primary}
                />
                <AppText size={15} color={COLORS.textPrimary} weight="bold">
                  {currentGrade || STRINGS.gradeSelectPlaceholder}
                </AppText>
              </View>
              <Ionicons
                name={isGradeDropdownOpen ? "chevron-up" : "chevron-down"}
                size={18}
                color={COLORS.textSecondary}
              />
            </TouchableOpacity>

            {isGradeDropdownOpen ? (
              <View style={styles.dropdownMenu}>
                {GRADE_OPTIONS.map((gradeOption, index) => {
                  const isSelected = currentGrade === gradeOption;
                  return (
                    <TouchableOpacity
                      key={gradeOption}
                      activeOpacity={0.7}
                      style={[
                        styles.dropdownOption,
                        isSelected && styles.dropdownOptionSelected,
                        index === GRADE_OPTIONS.length - 1 &&
                          styles.dropdownOptionLast,
                      ]}
                      onPress={() => {
                        setValue("grade", gradeOption, {
                          shouldValidate: true,
                        });
                        setIsGradeDropdownOpen(false);
                      }}
                    >
                      <View style={styles.dropdownOptionRow}>
                        <Ionicons
                          name={
                            isSelected ? "radio-button-on" : "radio-button-off"
                          }
                          size={18}
                          color={isSelected ? COLORS.primary : COLORS.textMuted}
                        />
                        <AppText
                          size={14}
                          weight={isSelected ? "bold" : "regular"}
                          color={
                            isSelected ? COLORS.primary : COLORS.textPrimary
                          }
                        >
                          {gradeOption}
                        </AppText>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : null}

            {errors.grade?.message ? (
              <AppText size={12} color={COLORS.danger} style={styles.errorText}>
                {errors.grade.message}
              </AppText>
            ) : null}
          </View>

          {/* Talent */}
          <Controller
            control={control}
            name="talent"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppTextInput
                label={STRINGS.talentLabel}
                placeholder={STRINGS.talentPlaceholder}
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                rightIcon={
                  <Ionicons
                    name="sparkles-outline"
                    size={20}
                    color={COLORS.textMuted}
                  />
                }
              />
            )}
          />

          {/* Notes */}
          <Controller
            control={control}
            name="notes"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppTextInput
                label={STRINGS.notesLabel}
                placeholder={STRINGS.notesPlaceholder}
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                multiline
                numberOfLines={3}
                style={styles.textArea}
              />
            )}
          />

          {/* Submit Button */}
          <AppButton
            title={STRINGS.saveYouthButton}
            variant="primary"
            size="large"
            loading={isSubmitting || addYouthMutation.isPending}
            onPress={handleSubmit(onSubmit)}
            style={styles.submitBtn}
            icon={
              <Ionicons
                name="save-outline"
                size={22}
                color={COLORS.textLight}
              />
            }
          />
        </AppCard>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 48,
  },
  formCard: {
    borderRadius: 20,
    padding: 20,
  },
  photoContainer: {
    alignItems: "center",
    marginBottom: 20,
  },
  photoBox: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: COLORS.primaryBackground,
    borderWidth: 2,
    borderColor: COLORS.primaryLight,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  previewImage: {
    width: "100%",
    height: "100%",
  },
  photoPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  photoText: {
    marginTop: 4,
    textAlign: "center",
  },
  changePhotoBtn: {
    marginTop: 8,
  },
  locationWrapper: {
    marginBottom: 16,
  },
  coordsBadge: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
    justifyContent: "center",
    backgroundColor: COLORS.successLight,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignSelf: "center",
  },
  datePickerSection: {
    marginBottom: 16,
  },
  dateLabel: {
    marginBottom: 6,
    textAlign: "right",
  },
  dateSelector: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    height: 52,
  },
  dropdownSection: {
    marginBottom: 16,
  },
  fieldLabel: {
    marginBottom: 6,
    textAlign: "right",
  },
  gradeSelector: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    height: 52,
  },
  gradeSelectorActive: {
    borderColor: COLORS.primary,
  },
  gradeSelectorContent: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
  },
  dropdownMenu: {
    marginTop: 6,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  dropdownOption: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dropdownOptionRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dropdownOptionSelected: {
    backgroundColor: COLORS.primaryBackground,
  },
  dropdownOptionLast: {
    borderBottomWidth: 0,
  },
  errorText: {
    marginTop: 4,
    textAlign: "right",
  },
  textArea: {
    height: 80,
    textAlignVertical: "top",
  },
  submitBtn: {
    marginTop: 12,
  },
});
