import React from "react";
import {
  ScrollView,
  StyleSheet,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { useAddYouth } from "@/hooks/useAddYouth";
import { youthSchema, YouthFormValues } from "@/validations/youth";
import { AppCard } from "@/components/AppCard";
import { AppButton } from "@/components/AppButton";
import { AppTextInput } from "@/components/AppTextInput";
import { AppDatePicker } from "@/components/AppDatePicker";
import { AppImagePicker } from "@/components/AppImagePicker";
import { AppLocationPicker } from "@/components/AppLocationPicker";
import { AppDropdownPicker } from "@/components/AppDropdownPicker";
import { COLORS } from "@/constants/colors";
import { STRINGS } from "@/constants/strings";
import { Ionicons } from "@expo/vector-icons";
import { GRADE_OPTIONS } from "@/constants";
import { OfflineBanner } from "@/components/OfflineBanner";

export const AddYouthScreen: React.FC = () => {
  const router = useRouter();
  const { user } = useAuth();
  const servantId = user?.id ?? "";
  const servantName = user?.name ?? "";

  const addYouthMutation = useAddYouth();

  const {
    control,
    handleSubmit,
    setValue,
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

  const onSubmit = async (values: YouthFormValues) => {
    try {
      await addYouthMutation.mutateAsync({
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

          {/* Phone */}
          <Controller
            control={control}
            name="phone"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppTextInput
                label={STRINGS.phoneLabel}
                placeholder={STRINGS.phonePlaceholder}
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                keyboardType="phone-pad"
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
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                keyboardType="phone-pad"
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
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                keyboardType="phone-pad"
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
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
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
  submitBtn: {
    marginTop: 12,
  },
});
