import { AppButton } from "@/components/AppButton";
import { AppCard } from "@/components/AppCard";
import { AppText } from "@/components/AppText";
import { AppTextInput } from "@/components/AppTextInput";
import { COLORS } from "@/constants/colors";
import { STRINGS } from "@/constants/strings";
import { useAuth } from "@/context/AuthContext";
import { LoginFormValues, loginSchema } from "@/validations/auth";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

export const LoginScreen: React.FC = () => {
  const { login } = useAuth();
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      phone: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    const result = await login(values.phone, values.password);

    if (result.success) {
      router.replace("/");
    } else {
      setServerError(result.error || STRINGS.userNotFound);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.keyboardView}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <MaterialCommunityIcons
              name="church"
              size={48}
              color={COLORS.accent}
            />
          </View>

          <AppText
            weight="bold"
            size={28}
            color={COLORS.primary}
            align="center"
            style={styles.title}
          >
            {STRINGS.appTitle}
          </AppText>

          <AppText
            size={15}
            color={COLORS.textSecondary}
            align="center"
            style={styles.subtitle}
          >
            {STRINGS.appSubtitle}
          </AppText>
        </View>

        <AppCard style={styles.card}>
          <AppText
            weight="bold"
            size={20}
            color={COLORS.textPrimary}
            style={styles.cardTitle}
          >
            {STRINGS.loginTitle}
          </AppText>

          {serverError ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={20} color={COLORS.danger} />

              <AppText
                size={13}
                color={COLORS.danger}
                style={styles.errorBannerText}
              >
                {serverError}
              </AppText>
            </View>
          ) : null}

          <Controller
            control={control}
            name="phone"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppTextInput
                label={STRINGS.phoneLabel}
                placeholder={STRINGS.phonePlaceholder}
                keyboardType="phone-pad"
                autoComplete="tel"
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

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppTextInput
                label={STRINGS.passwordLabel}
                placeholder={STRINGS.passwordPlaceholder}
                secureTextEntry={!showPassword}
                autoComplete="password"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.password?.message}
                rightIcon={
                  <Ionicons
                    name="lock-closed-outline"
                    size={20}
                    color={COLORS.textMuted}
                  />
                }
                leftIcon={
                  <TouchableOpacity
                    onPress={() => setShowPassword((prev) => !prev)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Ionicons
                      name={showPassword ? "eye-off-outline" : "eye-outline"}
                      size={20}
                      color={COLORS.textMuted}
                    />
                  </TouchableOpacity>
                }
              />
            )}
          />

          <AppButton
            title={STRINGS.loginButton}
            variant="primary"
            size="large"
            loading={isSubmitting}
            onPress={handleSubmit(onSubmit)}
            style={styles.submitButton}
            icon={
              <Ionicons
                name="log-in-outline"
                size={22}
                color={COLORS.textLight}
              />
            }
          />
        </AppCard>

        <View style={styles.footer}>
          <AppText size={12} color={COLORS.textMuted} align="center">
            {STRINGS.churchName}
          </AppText>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
  },
  header: {
    alignItems: "center",
    marginBottom: 32,
  },
  logoContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: COLORS.primaryBackground,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  title: {
    marginBottom: 6,
  },
  subtitle: {
    lineHeight: 22,
  },
  card: {
    padding: 24,
    borderRadius: 24,
  },
  cardTitle: {
    marginBottom: 6,
    textAlign: "right",
  },
  errorBanner: {
    flexDirection: "row-reverse",
    alignItems: "center",
    backgroundColor: COLORS.dangerLight,
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
  },
  errorBannerText: {
    flex: 1,
    textAlign: "right",
  },
  submitButton: {
    marginTop: 8,
  },
  footer: {
    marginTop: 32,
    alignItems: "center",
  },
});
