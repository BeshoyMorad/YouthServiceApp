import React, { useState, useMemo } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Image,
} from "react-native";
import { useYouthList } from "@/hooks/useYouthList";
import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppBadge } from "@/components/AppBadge";
import { AppTextInput } from "@/components/AppTextInput";
import { AppLoader } from "@/components/AppLoader";
import { COLORS } from "@/constants/colors";
import { STRINGS } from "@/constants/strings";
import { useRouter } from "expo-router";
import { APP_ROUTES } from "@/navigation/routes";
import { makePhoneCall } from "@/utils/communication";
import { YouthRecord } from "@/types";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { OfflinePlaceholder } from "@/components/OfflinePlaceholder";
import { OfflineBanner } from "@/components/OfflineBanner";
import { Ionicons } from "@expo/vector-icons";

export const AllYouthScreen: React.FC = () => {
  const router = useRouter();
  const { isOnline } = useNetworkStatus();
  const [searchQuery, setSearchQuery] = useState("");
  const { data: youthList, isLoading, refetch, isRefetching } = useYouthList();

  const filteredYouth = useMemo(() => {
    if (!youthList) return [];
    return youthList.filter((item) => {
      return (
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.grade.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.servant_name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    });
  }, [youthList, searchQuery]);

  const renderYouthItem = ({ item }: { item: YouthRecord }) => {
    const hasPhoto = !!item.photo_url;

    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => router.push(APP_ROUTES.admin.youthProfile(item.id))}
      >
        <AppCard style={styles.card}>
          <View style={styles.row}>
            {hasPhoto ? (
              <Image source={{ uri: item.photo_url }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarFallback}>
                <AppText weight="bold" size={18} color={COLORS.primary}>
                  {item.name.slice(0, 1)}
                </AppText>
              </View>
            )}

            <View style={styles.detailsCol}>
              <AppText weight="bold" size={16} color={COLORS.textPrimary}>
                {item.name}
              </AppText>
              <View style={styles.badgeRow}>
                <AppText size={14} color={COLORS.primary}>
                  {item.servant_name}
                </AppText>
                <AppBadge label={item.grade} variant="primary" />
              </View>
            </View>

            <TouchableOpacity
              style={styles.callBtn}
              onPress={() => makePhoneCall(item.phone)}
            >
              <Ionicons name="call" size={16} color={COLORS.textLight} />
            </TouchableOpacity>
          </View>
        </AppCard>
      </TouchableOpacity>
    );
  };

  const hasNoData = !youthList || youthList.length === 0;

  if (!isOnline && hasNoData) {
    return (
      <OfflinePlaceholder
        title="دليل المخدومين غير متوفر دون اتصال"
        message="أنت غير متصل بالإنترنت ولم يتم تحميل دليل المخدومين مسبقاً على هذا الجهاز. يرجى الاتصال بالإنترنت والضغط على إعادة المحاولة."
        onRetry={refetch}
      />
    );
  }

  if (isLoading && hasNoData) {
    return <AppLoader fullScreen message="جاري تحميل دليل الشباب..." />;
  }

  return (
    <View style={styles.container}>
      <OfflineBanner />

      <View style={styles.topBar}>
        <AppText weight="bold" size={22} color={COLORS.textPrimary}>
          {STRINGS.allYouthTitle}
        </AppText>
        <AppText size={13} color={COLORS.textSecondary}>
          إجمالي المسجلين: {youthList?.length || 0}
        </AppText>
      </View>

      <View style={styles.searchSection}>
        <AppTextInput
          placeholder="ابحث بالاسم أو المرحلة أو هاتف الخادم..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          rightIcon={
            <Ionicons name="search" size={20} color={COLORS.textMuted} />
          }
        />
      </View>

      <FlatList
        data={filteredYouth}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderYouthItem}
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
              size={56}
              color={COLORS.borderDark}
            />
            <AppText
              size={15}
              color={COLORS.textSecondary}
              style={styles.emptyText}
            >
              لا توجد نتائج مطابقة للبحث
            </AppText>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    alignItems: "flex-end",
  },
  searchSection: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  listContent: {
    padding: 16,
    gap: 10,
  },
  card: {
    borderRadius: 16,
    padding: 14,
  },
  row: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primaryBackground,
    alignItems: "center",
    justifyContent: "center",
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
  detailsCol: {
    flex: 1,
    alignItems: "flex-end",
  },
  badgeRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  callBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyText: {
    marginTop: 12,
  },
});
