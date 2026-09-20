import React from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
  StyleProp,
  ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { useSyncStatus } from "@/hooks/useSyncStatus";
import { AppText } from "@/components/AppText";
import { COLORS } from "@/constants/colors";

export interface OfflineBannerProps {
  message?: string;
  showPendingCount?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Reusable banner indicating offline status and/or pending sync mutations.
 * Returns null when connected to the internet with no pending mutations.
 */
export const OfflineBanner: React.FC<OfflineBannerProps> = ({
  message,
  showPendingCount = true,
  style,
}) => {
  const { isOnline } = useNetworkStatus();
  const { pendingCount, flushQueue } = useSyncStatus();

  // If online and nothing is pending to sync, hide banner completely
  if (isOnline && pendingCount === 0) {
    return null;
  }

  // State 1: Completely offline
  if (!isOnline) {
    return (
      <View style={[styles.banner, styles.offlineBanner, style]}>
        <Ionicons name="cloud-offline-outline" size={18} color="#b45309" />
        <View style={styles.textContainer}>
          <AppText size={12} weight="bold" color="#92400e" style={styles.text}>
            {message || "وضع عدم الاتصال: يتم عرض البيانات المحفوظة محلياً."}
          </AppText>
          {showPendingCount && pendingCount > 0 && (
            <AppText size={11} color="#b45309" style={styles.text}>
              {`لديك ${pendingCount} تعديل بانتظار المزامنة عند عودة الإنترنت.`}
            </AppText>
          )}
        </View>
      </View>
    );
  }

  // State 2: Online with pending mutations syncing
  return (
    <View style={[styles.banner, styles.syncingBanner, style]}>
      <Ionicons name="sync-outline" size={18} color={COLORS.primary} />
      <View style={styles.textContainer}>
        <AppText
          size={12}
          weight="bold"
          color={COLORS.primary}
          style={styles.text}
        >
          {`جاري مزامنة ${pendingCount} تعديل مع السيرفر...`}
        </AppText>
      </View>
      <TouchableOpacity
        onPress={() => flushQueue()}
        style={styles.syncButton}
        activeOpacity={0.7}
      >
        <AppText size={11} weight="bold" color={COLORS.primary}>
          مزامنة الآن
        </AppText>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row-reverse",
    alignItems: "center",
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginHorizontal: 16,
    marginVertical: 6,
    gap: 10,
  },
  offlineBanner: {
    backgroundColor: "#fef3c7",
    borderWidth: 1,
    borderColor: "#fde68a",
  },
  syncingBanner: {
    backgroundColor: COLORS.primaryBackground,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
  },
  textContainer: {
    flex: 1,
    alignItems: "flex-end",
  },
  text: {
    textAlign: "right",
  },
  syncButton: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: "#ffffff",
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
  },
});
