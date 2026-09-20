import { AppBadge } from "@/components/AppBadge";
import { AppButton } from "@/components/AppButton";
import { AppCard } from "@/components/AppCard";
import { AppText } from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { STRINGS } from "@/constants/strings";
import { useAuth } from "@/context/AuthContext";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Alert, StyleSheet, View } from "react-native";
import { OfflineBanner } from "@/components/OfflineBanner";

export const ProfileScreen: React.FC = () => {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    Alert.alert(STRINGS.logout, STRINGS.logoutConfirm, [
      { text: STRINGS.cancel, style: "cancel" },
      {
        text: STRINGS.logout,
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/");
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <OfflineBanner style={{ marginBottom: 12, marginHorizontal: 0 }} />

      <AppCard style={styles.card}>
        <View style={styles.avatarLarge}>
          <Ionicons name="person" size={40} color={COLORS.primary} />
        </View>

        <AppText
          weight="bold"
          size={22}
          color={COLORS.textPrimary}
          align="center"
        >
          {user?.name || "مستخدم الخدمة"}
        </AppText>

        <AppText
          size={15}
          color={COLORS.textSecondary}
          align="center"
          style={styles.phone}
        >
          {user?.phone}
        </AppText>

        <View style={styles.badgeWrapper}>
          <AppBadge
            label={
              user?.role === "admin" ? STRINGS.roleAdmin : STRINGS.roleServant
            }
            variant={user?.role === "admin" ? "accent" : "primary"}
            size="medium"
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <MaterialCommunityIcons
            name="church"
            size={20}
            color={COLORS.textMuted}
          />
          <AppText weight="semiBold" size={14} color={COLORS.textSecondary}>
            {STRINGS.churchName}
          </AppText>
        </View>

        <View style={styles.infoRow}>
          <Ionicons
            name="information-circle-outline"
            size={20}
            color={COLORS.textMuted}
          />
          <AppText size={14} color={COLORS.textSecondary}>
            إصدار التطبيق: 1.0.0
          </AppText>
        </View>

        <AppButton
          title={STRINGS.logout}
          variant="danger"
          size="medium"
          onPress={handleLogout}
          style={styles.logoutBtn}
          icon={
            <Ionicons
              name="log-out-outline"
              size={20}
              color={COLORS.textLight}
            />
          }
        />
      </AppCard>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 20,
    justifyContent: "center",
  },
  card: {
    alignItems: "center",
    padding: 24,
    borderRadius: 24,
  },
  avatarLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primaryBackground,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  phone: {
    marginTop: 4,
    marginBottom: 12,
  },
  badgeWrapper: {
    marginBottom: 20,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    width: "100%",
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    width: "100%",
    paddingVertical: 8,
  },
  logoutBtn: {
    marginTop: 24,
    width: "100%",
  },
});
