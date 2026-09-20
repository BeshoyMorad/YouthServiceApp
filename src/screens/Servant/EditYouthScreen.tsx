import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  Platform,
  KeyboardAvoidingView,
  Modal,
} from "react-native";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import DateTimePicker, {
  DateTimePickerAndroid,
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { useYouthById } from "@/hooks/useYouthList";
import { useUpdateYouth } from "@/hooks/useAddYouth";
import { youthSchema, YouthFormValues } from "@/validations/youth";
import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppButton } from "@/components/AppButton";
import { AppTextInput } from "@/components/AppTextInput";
import { AppLoader } from "@/components/AppLoader";
import { COLORS } from "@/constants/colors";
import { STRINGS } from "@/constants/strings";
import { toISODateString } from "@/utils/date";
import { APP_ROUTES } from "@/navigation/routes";
import { Ionicons } from "@expo/vector-icons";

const GRADE_OPTIONS: YouthFormValues["grade"][] = [
  "أولى ثانوي",
  "تانية ثانوي",
  "تالتة ثانوي",
];

export const EditYouthScreen: React.FC = () => {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();

  const { data: youth, isLoading: isYouthLoading } = useYouthById(id);
  const updateYouthMutation = useUpdateYouth();

  const [selectedImageBase64, setSelectedImageBase64] = useState<string | null>(
    null,
  );
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [tempBirthdate, setTempBirthdate] = useState<Date>(
    new Date(2010, 0, 1),
  );
  const [isGradeDropdownOpen, setIsGradeDropdownOpen] = useState(false);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<YouthFormValues>({
    resolver: zodResolver(youthSchema),
    defaultValues: {
      id: id || "",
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
      servant_id: user?.id ?? "",
      servant_name: user?.name ?? "",
    },
  });

  // Prepopulate form when youth is loaded
  useEffect(() => {
    if (youth) {
      reset({
        id: youth.id,
        name: youth.name || "",
        address: youth.address || "",
        phone: youth.phone || "",
        father_phone: youth.father_phone || "",
        mother_phone: youth.mother_phone || "",
        birthdate: youth.birthdate
          ? youth.birthdate.split("T")[0]
          : "2015-01-01",
        grade: youth.grade || "أولى ثانوي",
        gps_location: youth.gps_location || "",
        talent: youth.talent || "",
        notes: youth.notes || "",
        photo_url: youth.photo_url || "",
        servant_id: youth.servant_id || user?.id || "",
        servant_name: youth.servant_name || user?.name || "",
      });

      if (youth.photo_url) {
        setSelectedImageUri(youth.photo_url);
      }
    }
  }, [youth, reset, user]);

  // eslint-disable-next-line react-hooks/incompatible-library
  const currentGps = watch("gps_location");
  const currentBirthdate = watch("birthdate");
  const currentGrade = watch("grade");

  const parsedBirthdate = useMemo(() => {
    if (!currentBirthdate) return new Date(2010, 0, 1);
    const clean = currentBirthdate.split("T")[0];
    const parts = clean.split("-");
    if (parts.length === 3) {
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      const d = parseInt(parts[2], 10);
      if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
        return new Date(y, m, d);
      }
    }
    const fallback = new Date(currentBirthdate);
    return isNaN(fallback.getTime()) ? new Date(2010, 0, 1) : fallback;
  }, [currentBirthdate]);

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
      Alert.alert("تم بنجاح", `تم التقاط إحداثيات الموقع:\n${gpsCoords}`);
    } catch (error) {
      console.error("[EditYouthScreen] Location error:", error);
      Alert.alert("خطأ", "تعذر الحصول على الموقع الجغرافي. تأكد من تفعيل GPS.");
    } finally {
      setIsLocating(false);
    }
  };

  const handleOpenDatePicker = () => {
    const initialDate = parsedBirthdate;
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: initialDate,
        onChange: (event: DateTimePickerEvent, selectedDate?: Date) => {
          if (event.type === "set" && selectedDate) {
            setValue("birthdate", toISODateString(selectedDate), {
              shouldValidate: true,
              shouldDirty: true,
            });
          }
        },
        mode: "date",
        maximumDate: new Date(),
        minimumDate: new Date(1990, 0, 1),
      });
    } else {
      setTempBirthdate(initialDate);
      setShowDatePicker(true);
    }
  };

  const onSubmit = async (values: YouthFormValues) => {
    try {
      await updateYouthMutation.mutateAsync({
        id: youth?.id || id || "",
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
        servant_id: values.servant_id || youth?.servant_id || user?.id || "",
        servant_name:
          values.servant_name || youth?.servant_name || user?.name || "",
      });

      Alert.alert("نجاح", "تم تحديث بيانات المخدوم بنجاح!", [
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
    } catch (error) {
      console.error("[EditYouthScreen] Update failed:", error);
      Alert.alert("خطأ", "حدث خطأ أثناء تحديث البيانات، يرجى إعادة المحاولة.");
    }
  };

  if (isYouthLoading && !youth) {
    return <AppLoader fullScreen message="جاري تحميل بيانات المخدوم..." />;
  }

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
                  style={styles.avatarImage}
                />
              ) : (
                <View style={styles.photoPlaceholder}>
                  <Ionicons name="camera" size={32} color={COLORS.primary} />
                  <AppText size={12} color={COLORS.primary} weight="semiBold">
                    تغيير الصورة
                  </AppText>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handlePickPhoto}
              style={styles.changePhotoTextBtn}
            >
              <AppText size={13} color={COLORS.primary} weight="bold">
                {selectedImageUri ? "تغيير الصورة الشخصية" : "إضافة صورة"}
              </AppText>
            </TouchableOpacity>
          </View>

          {/* Full Name */}
          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppTextInput
                label={`${STRINGS.nameLabel} *`}
                placeholder="مثال: يوسف مايكل كامل"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                error={errors.name?.message}
                rightIcon={
                  <Ionicons name="person" size={20} color={COLORS.textMuted} />
                }
              />
            )}
          />

          {/* Grade Selector */}
          <View style={styles.fieldWrapper}>
            <AppText
              weight="semiBold"
              size={14}
              color={COLORS.textSecondary}
              style={styles.label}
            >
              المرحلة الدراسية *
            </AppText>
            <TouchableOpacity
              style={styles.dropdownTrigger}
              onPress={() => setIsGradeDropdownOpen(!isGradeDropdownOpen)}
            >
              <Ionicons
                name={isGradeDropdownOpen ? "chevron-up" : "chevron-down"}
                size={20}
                color={COLORS.textMuted}
              />
              <AppText size={15} color={COLORS.textPrimary} weight="bold">
                {currentGrade}
              </AppText>
            </TouchableOpacity>

            {isGradeDropdownOpen && (
              <View style={styles.dropdownMenu}>
                {GRADE_OPTIONS.map((g) => (
                  <TouchableOpacity
                    key={g}
                    style={[
                      styles.dropdownOption,
                      currentGrade === g && styles.dropdownOptionActive,
                    ]}
                    onPress={() => {
                      setValue("grade", g);
                      setIsGradeDropdownOpen(false);
                    }}
                  >
                    <AppText
                      size={14}
                      color={
                        currentGrade === g ? COLORS.primary : COLORS.textPrimary
                      }
                      weight={currentGrade === g ? "bold" : "regular"}
                    >
                      {g}
                    </AppText>
                    {currentGrade === g && (
                      <Ionicons
                        name="checkmark"
                        size={18}
                        color={COLORS.primary}
                      />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Birthdate Picker */}
          <View style={styles.fieldWrapper}>
            <AppText
              weight="semiBold"
              size={14}
              color={COLORS.textSecondary}
              style={styles.label}
            >
              {STRINGS.birthdateLabel} *
            </AppText>
            <TouchableOpacity
              style={styles.datePickerTrigger}
              onPress={handleOpenDatePicker}
            >
              <Ionicons
                name="calendar-outline"
                size={20}
                color={COLORS.textMuted}
              />
              <AppText size={15} color={COLORS.textPrimary} weight="semiBold">
                {currentBirthdate
                  ? currentBirthdate.split("T")[0]
                  : "اختر تاريخ الميلاد"}
              </AppText>
            </TouchableOpacity>

            {errors.birthdate && (
              <AppText size={12} color={COLORS.danger} style={styles.errorText}>
                {errors.birthdate.message}
              </AppText>
            )}
          </View>

          {/* Youth Mobile */}
          <Controller
            control={control}
            name="phone"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppTextInput
                label={`${STRINGS.youthPhoneLabel} *`}
                placeholder="مثال: 01234567890"
                keyboardType="phone-pad"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                error={errors.phone?.message}
                rightIcon={
                  <Ionicons name="call" size={20} color={COLORS.textMuted} />
                }
              />
            )}
          />

          {/* Father's Mobile */}
          <Controller
            control={control}
            name="father_phone"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppTextInput
                label={STRINGS.fatherPhoneLabel}
                placeholder="رقم هاتف الأب (اختياري)"
                keyboardType="phone-pad"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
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

          {/* Mother's Mobile */}
          <Controller
            control={control}
            name="mother_phone"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppTextInput
                label={STRINGS.motherPhoneLabel}
                placeholder="رقم هاتف الأم (اختياري)"
                keyboardType="phone-pad"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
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

          {/* Address */}
          <Controller
            control={control}
            name="address"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppTextInput
                label={`${STRINGS.addressLabel} *`}
                placeholder="الشارع، رقم العمارة، الشقة، المنطقة"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                error={errors.address?.message}
                rightIcon={
                  <Ionicons
                    name="location-outline"
                    size={20}
                    color={COLORS.textMuted}
                  />
                }
              />
            )}
          />

          {/* GPS Location Button */}
          <View style={styles.fieldWrapper}>
            <AppText
              weight="semiBold"
              size={14}
              color={COLORS.textSecondary}
              style={styles.label}
            >
              {STRINGS.getLocation}
            </AppText>
            <View style={styles.gpsRow}>
              <TouchableOpacity
                style={styles.gpsButton}
                onPress={handleGetLocation}
                disabled={isLocating}
              >
                <Ionicons
                  name={isLocating ? "hourglass-outline" : "navigate"}
                  size={18}
                  color={COLORS.textLight}
                />
                <AppText size={13} weight="bold" color={COLORS.textLight}>
                  {isLocating ? "جاري الالتقاط..." : "تحديث الإحداثيات"}
                </AppText>
              </TouchableOpacity>

              <View style={styles.gpsValueBox}>
                <AppText
                  size={13}
                  color={currentGps ? COLORS.textPrimary : COLORS.textMuted}
                >
                  {currentGps || "لم يتم تحديد موقع"}
                </AppText>
              </View>
            </View>
          </View>

          {/* Talent */}
          <Controller
            control={control}
            name="talent"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppTextInput
                label={STRINGS.talentLabel}
                placeholder="ألحان، رسم، تمثيل، موسيقى، خطابة..."
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                error={errors.talent?.message}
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
                placeholder="أي ملاحظات رعوية أو صحية أو شخصية..."
                multiline
                numberOfLines={3}
                style={styles.textArea}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                error={errors.notes?.message}
              />
            )}
          />

          {/* Save Button */}
          <AppButton
            title="حفظ التعديلات"
            onPress={handleSubmit(onSubmit)}
            loading={isSubmitting || updateYouthMutation.isPending}
            style={styles.submitButton}
          />
        </AppCard>
      </ScrollView>

      {/* iOS Date Picker Modal */}
      {Platform.OS === "ios" && (
        <Modal
          visible={showDatePicker}
          transparent
          animationType="fade"
          onRequestClose={() => setShowDatePicker(false)}
        >
          <View style={styles.datePickerModalOverlay}>
            <View style={styles.datePickerModalCard}>
              <View style={styles.datePickerModalHeader}>
                <TouchableOpacity
                  onPress={() => setShowDatePicker(false)}
                  style={styles.datePickerModalBtn}
                >
                  <AppText size={15} color={COLORS.danger} weight="bold">
                    إلغاء
                  </AppText>
                </TouchableOpacity>

                <AppText size={16} weight="bold" color={COLORS.textPrimary}>
                  تاريخ الميلاد
                </AppText>

                <TouchableOpacity
                  onPress={() => {
                    setValue("birthdate", toISODateString(tempBirthdate), {
                      shouldValidate: true,
                      shouldDirty: true,
                    });
                    setShowDatePicker(false);
                  }}
                  style={styles.datePickerModalBtn}
                >
                  <AppText size={15} color={COLORS.primary} weight="bold">
                    تأكيد
                  </AppText>
                </TouchableOpacity>
              </View>

              <DateTimePicker
                value={tempBirthdate}
                mode="date"
                display="spinner"
                themeVariant="light"
                textColor="#000000"
                onValueChange={(_, date) => {
                  if (date) setTempBirthdate(date);
                }}
                maximumDate={new Date()}
                minimumDate={new Date(1990, 0, 1)}
                style={styles.iosPicker}
              />
            </View>
          </View>
        </Modal>
      )}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  formCard: {
    padding: 18,
    borderRadius: 16,
  },
  photoContainer: {
    alignItems: "center",
    marginBottom: 20,
  },
  photoBox: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.primaryBackground,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  photoPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  avatarImage: {
    width: 100,
    height: 100,
  },
  changePhotoTextBtn: {
    marginTop: 8,
  },
  fieldWrapper: {
    marginBottom: 16,
    width: "100%",
  },
  label: {
    marginBottom: 6,
    textAlign: "right",
  },
  dropdownTrigger: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    height: 52,
  },
  dropdownMenu: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 4,
    overflow: "hidden",
  },
  dropdownOption: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dropdownOptionActive: {
    backgroundColor: COLORS.primaryBackground,
  },
  datePickerTrigger: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    height: 52,
  },
  gpsRow: {
    flexDirection: "row-reverse",
    gap: 10,
    alignItems: "center",
  },
  gpsButton: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    height: 52,
    borderRadius: 12,
  },
  gpsValueBox: {
    flex: 1,
    height: 52,
    justifyContent: "center",
    alignItems: "flex-end",
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: "top",
    paddingTop: 10,
  },
  submitButton: {
    marginTop: 10,
  },
  deleteButton: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.danger,
    backgroundColor: COLORS.dangerLight + "20",
  },
  errorText: {
    marginTop: 4,
    textAlign: "right",
  },
  datePickerModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  datePickerModalCard: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 30,
  },
  datePickerModalHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  datePickerModalBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  iosPicker: {
    height: 200,
    width: "100%",
    backgroundColor: "#FFFFFF",
  },
});
