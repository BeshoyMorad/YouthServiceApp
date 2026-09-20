import React, { useState, useMemo } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Image,
} from "react-native";
import { useAuth } from "@/context/AuthContext";
import { useMyGroup } from "@/hooks/useMyGroup";
import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppTextInput } from "@/components/AppTextInput";
import { AppLoader } from "@/components/AppLoader";
import { AppButton } from "@/components/AppButton";
import { COLORS } from "@/constants/colors";
import { STRINGS } from "@/constants/strings";
import { YouthRecord } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { AppBadge } from "@/components/AppBadge";
import { APP_ROUTES } from "@/navigation/routes";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { OfflinePlaceholder } from "@/components/OfflinePlaceholder";
import { OfflineBanner } from "@/components/OfflineBanner";

export const MyGroupScreen: React.FC = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { isOnline } = useNetworkStatus();
  const {
    data: youthList,
    isLoading,
    refetch,
    isRefetching,
  } = useMyGroup(user?.id);

  const [searchQuery, setSearchQuery] = useState("");

  const filteredYouth = useMemo(() => {
    if (!youthList) return [];
    return youthList.filter((item) => {
      const query = searchQuery.toLowerCase();

      return (
        item.name.toLowerCase().includes(query) ||
        (item.address && item.address.toLowerCase().includes(query)) ||
        (item.phone && item.phone.includes(query))
      );
    });
  }, [youthList, searchQuery]);

  const renderYouthCard = ({ item }: { item: YouthRecord }) => {
    const hasPhoto = !!item.photo_url;

    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() =>
          router.push(
            user?.role === "admin"
              ? APP_ROUTES.admin.youthProfile(item.id)
              : APP_ROUTES.servant.youthProfile(item.id),
          )
        }
      >
        <AppCard style={styles.card}>
          <View style={styles.cardHeader}>
            {hasPhoto ? (
              <Image
                source={{ uri: item.photo_url }}
                style={styles.avatarImage}
              />
            ) : (
              <View style={styles.avatarFallback}>
                <AppText weight="bold" size={18} color={COLORS.primary}>
                  {item.name.slice(0, 1)}
                </AppText>
              </View>
            )}

            <View style={styles.infoCol}>
              <View style={styles.nameRow}>
                <AppText weight="bold" size={17} color={COLORS.textPrimary}>
                  {item.name}
                </AppText>

                <AppBadge label={item.grade} variant="primary" />
              </View>

              {item.address ? (
                <View style={styles.addressRow}>
                  <Ionicons
                    name="location-outline"
                    size={14}
                    color={COLORS.textMuted}
                  />
                  <AppText
                    size={13}
                    color={COLORS.textSecondary}
                    numberOfLines={1}
                  >
                    {item.address}
                  </AppText>
                </View>
              ) : null}

              <View style={styles.phoneRow}>
                <Ionicons
                  name="call-outline"
                  size={13}
                  color={COLORS.textMuted}
                />
                <AppText
                  size={12}
                  color={COLORS.textMuted}
                  style={styles.phoneText}
                >
                  {item.phone}
                </AppText>
              </View>
            </View>

            <Ionicons name="chevron-back" size={20} color={COLORS.textMuted} />
          </View>
        </AppCard>
      </TouchableOpacity>
    );
  };

  const hasNoData = !youthList || youthList.length === 0;

  if (!isOnline && hasNoData) {
    return (
      <OfflinePlaceholder
        title="لا يمكن عرض المجموعة بدون إنترنت"
        message="أنت غير متصل بالإنترنت ولم يتم تحميل مخدومي مجموعتك مسبقاً. يرجى الاتصال بالإنترنت والضغط على إعادة المحاولة."
        onRetry={refetch}
      />
    );
  }

  if (isLoading && hasNoData) {
    return <AppLoader fullScreen message="جاري تحميل مخدومي المجموعة..." />;
  }

  return (
    <View style={styles.container}>
      <OfflineBanner />

      {/* Search Input */}
      <View style={styles.searchSection}>
        <AppTextInput
          placeholder={STRINGS.searchPlaceholder}
          value={searchQuery}
          onChangeText={setSearchQuery}
          containerStyle={styles.searchContainer}
          rightIcon={
            <Ionicons name="search" size={20} color={COLORS.textMuted} />
          }
        />
      </View>

      {/* Youth List */}
      <FlatList
        data={filteredYouth}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderYouthCard}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            colors={[COLORS.primary]}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons
              name="people-outline"
              size={64}
              color={COLORS.borderDark}
            />
            <AppText
              weight="semiBold"
              size={16}
              color={COLORS.textSecondary}
              align="center"
              style={styles.emptyText}
            >
              {STRINGS.noYouthFound}
            </AppText>
            <AppButton
              title="إضافة مخدوم جديد"
              variant="primary"
              size="medium"
              onPress={() => router.push(APP_ROUTES.servant.addYouth)}
              icon={
                <Ionicons
                  name="person-add"
                  size={18}
                  color={COLORS.textLight}
                />
              }
              style={styles.emptyAddBtn}
            />
          </View>
        }
      />

      {/* Floating Action Button (FAB) to Add Youth */}
      {filteredYouth.length > 0 ? (
        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.fab}
          onPress={() => router.push(APP_ROUTES.servant.addYouth)}
        >
          <Ionicons name="person-add" size={24} color={COLORS.textLight} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  searchSection: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  searchContainer: {
    marginBottom: 0,
  },
  listContent: {
    padding: 16,
    gap: 10,
    paddingBottom: 88,
  },
  card: {
    borderRadius: 18,
    padding: 14,
  },
  cardHeader: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
  },
  avatarImage: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.border,
  },
  avatarFallback: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primaryBackground,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  infoCol: {
    flex: 1,
    alignItems: "flex-end",
  },
  nameRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
  },
  addressRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
    marginTop: 3,
  },
  phoneRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  phoneText: {
    writingDirection: "ltr",
  },
  fab: {
    position: "absolute",
    bottom: 24,
    left: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    paddingHorizontal: 24,
  },
  emptyText: {
    marginTop: 16,
    marginBottom: 20,
  },
  emptyAddBtn: {
    minWidth: 180,
  },
});
