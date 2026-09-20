import React, { useState } from "react";
import { View, StyleSheet, ViewStyle } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { COLORS } from "@/constants/colors";
import { AppText } from "./AppText";
import { AppButton } from "./AppButton";

export interface OfflinePlaceholderProps {
  title?: string;
  message?: string;
  onRetry?: () => void | Promise<unknown>;
  fullScreen?: boolean;
  style?: ViewStyle;
}

export const OfflinePlaceholder: React.FC<OfflinePlaceholderProps> = ({
  title = "لا يوجد اتصال بالإنترنت",
  message = "أنت غير متصل بالإنترنت حالياً. يرجى التحقق من اتصال الشبكة وإعادة المحاولة.",
  onRetry,
  fullScreen = true,
  style,
}) => {
  const [retrying, setRetrying] = useState(false);

  const handleRetry = async () => {
    if (!onRetry || retrying) return;
    try {
      setRetrying(true);
      await Promise.resolve(onRetry());
    } finally {
      setRetrying(false);
    }
  };

  return (
    <View style={[styles.container, fullScreen && styles.fullScreen, style]}>
      {/* Icon Circle */}
      <View style={styles.iconCircle}>
        <MaterialIcons name="wifi-off" size={42} color={COLORS.primary} />
      </View>

      {/* Title */}
      <AppText weight="bold" size={18} color={COLORS.textPrimary} style={styles.title}>
        {title}
      </AppText>

      {/* Message */}
      <AppText
        size={14}
        color={COLORS.textSecondary}
        style={styles.message}
        align="center"
      >
        {message}
      </AppText>

      {/* Retry Button */}
      {onRetry ? (
        <AppButton
          title="إعادة المحاولة"
          variant="primary"
          size="medium"
          loading={retrying}
          onPress={handleRetry}
          style={styles.retryBtn}
          icon={
            <MaterialIcons
              name="refresh"
              size={18}
              color={COLORS.textLight}
              style={styles.btnIcon}
            />
          }
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  fullScreen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLORS.primaryBackground,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    borderWidth: 1.5,
    borderColor: COLORS.primary + "30",
  },
  title: {
    marginBottom: 8,
    textAlign: "center",
  },
  message: {
    maxWidth: 320,
    lineHeight: 22,
    marginBottom: 24,
    textAlign: "center",
  },
  retryBtn: {
    minWidth: 160,
  },
  btnIcon: {
    marginLeft: 6,
  },
});
