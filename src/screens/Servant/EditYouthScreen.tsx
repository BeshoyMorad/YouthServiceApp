import React, { useEffect } from "react";
import {
  ScrollView,
  StyleSheet,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { useYouthById } from "@/hooks/useYouthList";
import { useUpdateYouth } from "@/hooks/useAddYouth";
import { youthSchema, YouthFormValues } from "@/validations/youth";
import { AppCard } from "@/components/AppCard";
import { AppButton } from "@/components/AppButton";
import { AppTextInput } from "@/components/AppTextInput";
import { AppLoader } from "@/components/AppLoader";
import { AppDatePicker } from "@/components/AppDatePicker";
import { AppImagePicker } from "@/components/AppImagePicker";
import { AppLocationPicker } from "@/components/AppLocationPicker";
import { AppDropdownPicker } from "@/components/AppDropdownPicker";
import { COLORS } from "@/constants/colors";
import { STRINGS } from "@/constants/strings";
import { APP_ROUTES } from "@/navigation/routes";
import { Ionicons } from "@expo/vector-icons";
import { GRADE_OPTIONS } from "@/constants";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { OfflinePlaceholder } from "@/components/OfflinePlaceholder";
import { OfflineBanner } from "@/components/OfflineBanner";

export const EditYouthScreen: React.FC = () => {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { isOnline } = useNetworkStatus();

  const { data: youth, isLoading: isYouthLoading } = useYouthById(id);
  const updateYouthMutation = useUpdateYouth();

  const {
    control,
    handleSubmit,
    setValue,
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
    }
  }, [youth, reset, user]);

  const onSubmit = async (values: YouthFormValues) => {
    try {
      await updateYouthMutation.mutateAsync({
        id: youth?.id || id || "",
        name: values.name.trim(),
        address: values.address || "",
        phone: values.phone || "",
        father_phone: values.father_phone || "",
        mother_phone: values.mother_phone || "",
        birthdate: values.birthdate,
        grade: values.grade,
        gps_location: values.gps_location || "",
        talent: values.talent || "",
        notes: values.notes || "",
        photo_url: values.photo_url || "",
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

  if (!isOnline && !youth) {
    return (
      <OfflinePlaceholder
        title="بيانات المخدوم غير متوفرة دون اتصال"
        message="أنت غير متصل بالإنترنت ولم يتم تحميل بيانات هذا المخدوم على هذا الجهاز مسبقاً. يرجى الاتصال بالإنترنت والمحاولة مجدداً."
      />
    );
  }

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
        keyboardShouldPersistTaps="handled"
      >
        <OfflineBanner style={{ marginHorizontal: 0, marginBottom: 16 }} />

        <AppCard style={styles.formCard}>
          {/* Photo Picker */}
          <Controller
            control={control}
            name="photo_url"
            render={({ field: { value, onChange } }) => (
              <AppImagePicker value={value} onChange={onChange} />
            )}
          />

          {/* Name */}
          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppTextInput
                label={STRINGS.nameLabel}
                placeholder={STRINGS.namePlaceholder}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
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

          {/* Phone */}
          <Controller
            control={control}
            name="phone"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppTextInput
                label={STRINGS.phoneLabel}
                placeholder={STRINGS.phonePlaceholder}
                keyboardType="phone-pad"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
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
                placeholder={STRINGS.phonePlaceholder}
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

          {/* Mother Phone */}
          <Controller
            control={control}
            name="mother_phone"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppTextInput
                label={STRINGS.motherPhoneLabel}
                placeholder={STRINGS.phonePlaceholder}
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
                label={STRINGS.addressLabel}
                placeholder={STRINGS.addressPlaceholder}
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

          {/* Birthdate Picker */}
          <Controller
            control={control}
            name="birthdate"
            render={({ field: { value, onChange } }) => (
              <AppDatePicker
                label={STRINGS.birthdateLabel}
                value={value}
                onChange={onChange}
                maximumDate={new Date()}
                error={errors.birthdate?.message}
              />
            )}
          />

          {/* Grade Selection Dropdown */}
          <Controller
            control={control}
            name="grade"
            render={({ field: { value, onChange } }) => (
              <AppDropdownPicker
                label={`${STRINGS.gradeLabel} *`}
                placeholder={STRINGS.gradeSelectPlaceholder}
                items={GRADE_OPTIONS.map((g) => ({ label: g, value: g }))}
                value={value}
                onSelect={(val) => {
                  onChange(val);
                  setValue("grade", val as YouthFormValues["grade"], {
                    shouldValidate: true,
                  });
                }}
                error={errors.grade?.message}
              />
            )}
          />

          {/* GPS Location Picker */}
          <Controller
            control={control}
            name="gps_location"
            render={({ field: { value, onChange } }) => (
              <AppLocationPicker
                value={value}
                onChange={onChange}
                error={errors.gps_location?.message}
              />
            )}
          />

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
            icon={
              <Ionicons
                name="save-outline"
                size={20}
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
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  formCard: {
    padding: 20,
  },
  textArea: {
    height: 80,
    textAlignVertical: "top",
  },
  submitButton: {
    marginTop: 12,
  },
});
