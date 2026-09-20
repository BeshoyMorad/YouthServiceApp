import React from "react";
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
} from "react-native";
import { useRedFlags } from "@/hooks/useRedFlags";
import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppBadge } from "@/components/AppBadge";
import { AppLoader } from "@/components/AppLoader";
import { COLORS } from "@/constants/colors";
import { STRINGS } from "@/constants/strings";
import { makePhoneCall, openWhatsApp } from "@/utils/communication";
import { RedFlagYouth } from "@/types";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { OfflinePlaceholder } from "@/components/OfflinePlaceholder";
import { OfflineBanner } from "@/components/OfflineBanner";
import { Ionicons } from "@expo/vector-icons";

export const RedFlagsScreen: React.FC = () => {
  const { isOnline } = useNetworkStatus();
  const { data: redFlags, isLoading, refetch, isRefetching } = useRedFlags();

  const handleWhatsApp = (phoneNumber?: string) =>
    openWhatsApp(
      phoneNumber,
      "ايه الاخبار يا صاحبي وحشتنا في الكنيسة والاجتماع، بنطمن عليك!",
    );

  const renderRedFlagCard = ({ item }: { item: RedFlagYouth }) => {
    const { youth, flagReason } = item;

    return (
      <AppCard style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.flagIcon}>
            <Ionicons name="flag" size={20} color={COLORS.danger} />
          </View>
          <View style={styles.headerTextCol}>
            <AppText weight="bold" size={17} color={COLORS.textPrimary}>
              {youth.name}
            </AppText>

            <AppBadge label={youth.grade} variant="primary" />
          </View>
        </View>

        {/* Reason */}
        <View style={styles.reasonBox}>
          <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
          <AppText size={13} color={COLORS.danger} style={styles.reasonText}>
            {flagReason}
          </AppText>
        </View>

        {/* Servant Responsible Info */}
        <View style={styles.servantRow}>
          <View style={styles.servantDetails}>
            <AppText weight="semiBold" size={13} color={COLORS.textSecondary}>
              الخادم المسند: {youth.servant_name}
            </AppText>
          </View>
        </View>

        <View style={styles.cardActionsRow}>
          <TouchableOpacity
            style={[styles.contactButton, styles.callButton]}
            onPress={() => makePhoneCall(item.youth.phone)}
          >
            <Ionicons name="call" size={15} color={COLORS.textLight} />
            <AppText size={12} weight="bold" color={COLORS.textLight}>
              اتصال
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.contactButton, styles.whatsappButton]}
            onPress={() => handleWhatsApp(item.youth.phone)}
          >
            <Ionicons name="logo-whatsapp" size={15} color={COLORS.textLight} />
            <AppText size={12} weight="bold" color={COLORS.textLight}>
              واتساب
            </AppText>
          </TouchableOpacity>
        </View>
      </AppCard>
    );
  };

  const hasNoData = !redFlags || redFlags.length === 0;

  if (!isOnline && hasNoData) {
    return (
      <OfflinePlaceholder
        title="حالات الغياب غير متوفرة دون اتصال"
        message="أنت غير متصل بالإنترنت ولم يتم تحميل حالات الغياب مسبقاً على هذا الجهاز. يرجى الاتصال بالإنترنت والضغط على إعادة المحاولة."
        onRetry={refetch}
      />
    );
  }

  if (isLoading && hasNoData) {
    return <AppLoader fullScreen message="جاري حصر حالات الغياب..." />;
  }

  return (
    <View style={styles.container}>
      <OfflineBanner />

      {/* Top Header */}
      <View style={styles.topBar}>
        <View style={styles.topTitleCol}>
          <AppText weight="bold" size={22} color={COLORS.textPrimary}>
            {STRINGS.redFlagsTitle}
          </AppText>
          <AppText size={13} color={COLORS.textSecondary}>
            {STRINGS.redFlagsSubtitle}
          </AppText>
        </View>

        {redFlags && redFlags.length > 0 && (
          <AppBadge label={`${redFlags.length}`} variant="danger" />
        )}
      </View>

      <FlatList
        data={redFlags}
        keyExtractor={(item) => String(item.youth.id)}
        renderItem={renderRedFlagCard}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            colors={[COLORS.danger]}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons
              name="checkmark-circle-outline"
              size={72}
              color={COLORS.success}
            />
            <AppText
              weight="bold"
              size={18}
              color={COLORS.textPrimary}
              align="center"
              style={styles.emptyTitle}
            >
              {STRINGS.noRedFlags}
            </AppText>
            <AppText
              size={14}
              color={COLORS.textSecondary}
              align="center"
              style={styles.emptySubtitle}
            >
              جميع الشباب منتظمون في الحضور والتناول.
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
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  topTitleCol: {
    flex: 1,
    alignItems: "flex-end",
  },
  alertCountBadge: {
    flexDirection: "row-reverse",
    alignItems: "center",
    backgroundColor: COLORS.dangerLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
    marginLeft: 12,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  card: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    borderColor: COLORS.dangerLight,
  },
  cardHeader: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
    marginBottom: 10,
  },
  flagIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.dangerLight,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTextCol: {
    flex: 1,
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 6,
  },
  badgeRow: {
    flexDirection: "row-reverse",
    gap: 6,
    marginTop: 4,
  },
  reasonBox: {
    flexDirection: "row-reverse",
    alignItems: "center",
    backgroundColor: COLORS.dangerLight + "40",
    padding: 10,
    borderRadius: 10,
    gap: 8,
    marginBottom: 12,
  },
  reasonText: {
    flex: 1,
    textAlign: "right",
  },
  servantRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: COLORS.background,
    padding: 10,
    borderRadius: 12,
    marginBottom: 8,
  },
  servantDetails: {
    alignItems: "flex-end",
  },
  phoneLtr: {
    writingDirection: "ltr",
    marginTop: 2,
  },
  contactActions: {
    flexDirection: "row-reverse",
    gap: 8,
  },
  smallBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  callBtn: {
    backgroundColor: COLORS.primary,
  },
  waBtn: {
    backgroundColor: "#25D366",
  },
  directContactRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    lineHeight: 20,
  },
  cardActionsRow: {
    flexDirection: "row-reverse",
    gap: 10,
  },
  contactButton: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  callButton: {
    backgroundColor: COLORS.primary,
  },
  whatsappButton: {
    backgroundColor: "#25D366",
  },
});
